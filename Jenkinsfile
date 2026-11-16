pipeline {
    agent any

    triggers {
        pollSCM('H/2 * * * *')
    }

    options {
        disableConcurrentBuilds()
        timeout(time: 60, unit: 'MINUTES')
    }

    environment {
        DOCKERHUB_USER = 'gakuru1010'
        BACKEND_REPO = 'gakuru1010/stockmanagement-backend'
        FRONTEND_REPO = 'gakuru1010/stockmanagement-frontend'
        K8S_SERVER = 'https://127.0.0.1:6443'
        K8S_CA = '/etc/ssl/certs/k3s-server-ca.crt'
        K8S_NAMESPACE = 'stockmanagement'
        CI_NETWORK = "stockmanagement-ci-${BUILD_NUMBER}"
        CI_DB_CONTAINER = "stockmanagement-ci-db-${BUILD_NUMBER}"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.IMAGE_TAG = sh(
                        script: 'git rev-parse --short=7 HEAD',
                        returnStdout: true
                    ).trim()

                    env.BACKEND_IMAGE = "${BACKEND_REPO}:${IMAGE_TAG}"
                    env.FRONTEND_IMAGE = "${FRONTEND_REPO}:${IMAGE_TAG}"
                }
                echo "Building commit ${IMAGE_TAG}"
            }
        }

        stage('Backend Tests') {
            steps {
                sh '''
                    set -eu

                    cleanup() {
                        docker rm -f "$CI_DB_CONTAINER" >/dev/null 2>&1 || true
                        docker network rm "$CI_NETWORK" >/dev/null 2>&1 || true
                    }
                    trap cleanup EXIT

                    docker network create "$CI_NETWORK"

                    docker run -d \
                        --name "$CI_DB_CONTAINER" \
                        --network "$CI_NETWORK" \
                        --network-alias db \
                        -e MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1 \
                        -e MARIADB_DATABASE=stock_management \
                        mariadb:10.11

                    echo "Waiting for temporary CI database..."

                    for i in $(seq 1 60); do
                        if docker exec "$CI_DB_CONTAINER" \
                            mariadb-admin ping -h 127.0.0.1 --silent; then
                            break
                        fi
                        if [ "$i" -eq 60 ]; then
                            echo "CI database did not become ready."
                            exit 1
                        fi
                        sleep 2
                    done

                    docker run --rm \
                        --network "$CI_NETWORK" \
                        -v "$WORKSPACE:/workspace" \
                        -w /workspace \
                        -e SPRING_DATASOURCE_URL="jdbc:mysql://db:3306/stock_management?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC" \
                        -e SPRING_DATASOURCE_USERNAME=root \
                        -e SPRING_DATASOURCE_PASSWORD= \
                        maven:3.9-eclipse-temurin-21 \
                        mvn -B test
                '''
            }
        }

        stage('Frontend Checks') {
            steps {
                sh '''
                    docker run --rm \
                        -v "$WORKSPACE/frontend:/app" \
                        -w /app \
                        node:22-alpine \
                        sh -c "npm ci && npm run lint && npm run build"
                '''
            }
        }

        stage('Build Docker Images') {
            steps {
                sh '''
                    docker build \
                        -t "$BACKEND_IMAGE" \
                        -f Dockerfile .

                    docker build \
                        --build-arg VITE_API_URL= \
                        -t "$FRONTEND_IMAGE" \
                        -f frontend/Dockerfile frontend
                '''
            }
        }

        stage('Push Images to Docker Hub') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DH_USER',
                        passwordVariable: 'DH_TOKEN'
                    )
                ]) {
                    sh '''
                        set +x
                        echo "$DH_TOKEN" | docker login \
                            -u "$DH_USER" --password-stdin

                        docker push "$BACKEND_IMAGE"
                        docker push "$FRONTEND_IMAGE"

                        docker logout
                    '''
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'kubernetes-deployer-token',
                        variable: 'K8S_TOKEN'
                    )
                ]) {
                    sh '''
                        set +x
                        export KUBECONFIG=/dev/null

                        kubectl \
                            --server="$K8S_SERVER" \
                            --certificate-authority="$K8S_CA" \
                            --token="$K8S_TOKEN" \
                            --namespace="$K8S_NAMESPACE" \
                            set image deployment/backend \
                            backend="$BACKEND_IMAGE"

                        kubectl \
                            --server="$K8S_SERVER" \
                            --certificate-authority="$K8S_CA" \
                            --token="$K8S_TOKEN" \
                            --namespace="$K8S_NAMESPACE" \
                            set image deployment/frontend \
                            frontend="$FRONTEND_IMAGE"

                        kubectl \
                            --server="$K8S_SERVER" \
                            --certificate-authority="$K8S_CA" \
                            --token="$K8S_TOKEN" \
                            --namespace="$K8S_NAMESPACE" \
                            rollout status deployment/backend \
                            --timeout=180s

                        kubectl \
                            --server="$K8S_SERVER" \
                            --certificate-authority="$K8S_CA" \
                            --token="$K8S_TOKEN" \
                            --namespace="$K8S_NAMESPACE" \
                            rollout status deployment/frontend \
                            --timeout=180s
                    '''
                }
            }
        }

        stage('Application Smoke Test') {
            steps {
                sh '''
                    curl -fsS \
                        -o /dev/null \
                        http://192.168.140.128/login

                    echo "Application smoke test passed."
                '''
            }
        }
    }

    post {
        success {
            echo "CI/CD completed successfully. Image tag: ${IMAGE_TAG}"
        }
        failure {
            echo 'CI/CD failed. Check the stage logs before retrying.'
        }
    }
}
