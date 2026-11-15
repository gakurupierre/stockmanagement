import { useAuthStore } from '../store/auth'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

export async function apiFetch<T>(path: string, options: { method?: HttpMethod; body?: unknown; token?: string } = {}): Promise<T> {
  const { method = 'GET', body } = options
  const store = useAuthStore.getState()
  const token = options.token ?? store.token ?? undefined
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    let message = ''
    const raw = await res.text().catch(() => '')
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : null
      if (parsed && typeof parsed === 'object') {
        const obj = parsed as { message?: string; error?: string }
        message = obj.message || obj.error || raw || `HTTP ${res.status}`
      } else {
        message = raw || `HTTP ${res.status}`
      }
    } catch {
      message = raw || `HTTP ${res.status}`
    }
    if (res.status === 401 || res.status === 403) {
      // Clear auth and redirect to login
      store.logout()
      // best-effort client redirect
      if (typeof window !== 'undefined') {
        const here = window.location.pathname
        const target = here === '/login' ? '/login' : `/login`
        window.location.replace(target)
      }
      // Friendly message for auth errors
      if (res.status === 401) {
        message = 'Invalid email or password'
      }
    }
    // Trim long stack traces if any slipped through
    if (message.length > 300) message = message.slice(0, 300) + '…'
    throw new Error(message)
  }
  const ct = res.headers.get('content-type') || ''
  if (ct.includes('application/json')) return res.json() as Promise<T>
  // @ts-expect-error generic
  return undefined
}

// Auth
export interface AuthResponse { token: string }
export async function loginApi(email: string, password: string) {
  return apiFetch<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } })
}
export async function registerApi(fullName: string, email: string, password: string) {
  return apiFetch('/auth/register', { method: 'POST', body: { fullName, email, password } })
}

// Products / Inventory / Purchase Orders
export interface Product { id?: number; name: string; sku: string; unitPrice?: number; reorderLevel?: number | null; isActive?: boolean; categoryId?: number | null; supplierId?: number | null }
export interface Category { id?: number; name: string; description?: string }
export interface Supplier { id?: number; name: string; email?: string; phone?: string; address?: string }
export interface Customer { id?: number; name: string; email?: string; phone?: string; address?: string }
export interface InventoryId { warehouseId: number; productId: number }
export interface Inventory { id: InventoryId; quantity: number }
export interface PurchaseOrder { id: number; status?: string | null }
export interface Warehouse { id?: number; name: string; location?: string }

export async function fetchProducts(token?: string) {
  return apiFetch<Product[]>('/api/products', { token })
}
export async function fetchInventory(token?: string) {
  return apiFetch<Inventory[]>('/api/inventory', { token })
}
export async function fetchPurchaseOrders(token?: string) {
  return apiFetch<PurchaseOrder[]>('/api/purchase-orders', { token })
}
export async function fetchWarehouses(token?: string) {
  return apiFetch<Warehouse[]>('/api/warehouses', { token })
}
export async function fetchCategories(token?: string) {
  return apiFetch<Category[]>('/api/categories', { token })
}
export async function fetchSuppliers(token?: string) {
  return apiFetch<Supplier[]>('/api/suppliers', { token })
}
export async function fetchCustomers(token?: string) {
  return apiFetch<Customer[]>('/api/customers', { token })
}

// Inventory CRUD
export async function createInventory(data: { warehouseId: number; productId: number; quantity: number }, token?: string) {
  return apiFetch<Inventory>('/api/inventory', { method: 'PUT', body: data, token })
}
export async function updateInventory(data: { warehouseId: number; productId: number; quantity: number }, token?: string) {
  return apiFetch<Inventory>('/api/inventory', { method: 'PUT', body: data, token })
}
export async function deleteInventory(warehouseId: number, productId: number, token?: string) {
  return apiFetch<void>(`/api/inventory?warehouseId=${warehouseId}&productId=${productId}`, { method: 'DELETE', token })
}

// Product CRUD
export async function createProduct(data: Product, token?: string) {
  return apiFetch<Product>('/api/products', { method: 'POST', body: data, token })
}
export async function updateProduct(id: number, data: Product, token?: string) {
  return apiFetch<Product>(`/api/products/${id}`, { method: 'PUT', body: data, token })
}
export async function deleteProduct(id: number, token?: string) {
  return apiFetch<void>(`/api/products/${id}`, { method: 'DELETE', token })
}

// Category CRUD
export async function createCategory(data: Category, token?: string) {
  return apiFetch<Category>('/api/categories', { method: 'POST', body: data, token })
}
export async function updateCategory(id: number, data: Category, token?: string) {
  return apiFetch<Category>(`/api/categories/${id}`, { method: 'PUT', body: data, token })
}
export async function deleteCategory(id: number, token?: string) {
  return apiFetch<void>(`/api/categories/${id}`, { method: 'DELETE', token })
}

// Warehouse CRUD
export async function createWarehouse(data: Warehouse, token?: string) {
  return apiFetch<Warehouse>('/api/warehouses', { method: 'POST', body: data, token })
}
export async function updateWarehouse(id: number, data: Warehouse, token?: string) {
  return apiFetch<Warehouse>(`/api/warehouses/${id}`, { method: 'PUT', body: data, token })
}
export async function deleteWarehouse(id: number, token?: string) {
  return apiFetch<void>(`/api/warehouses/${id}`, { method: 'DELETE', token })
}

// Supplier CRUD
export async function createSupplier(data: Supplier, token?: string) {
  return apiFetch<Supplier>('/api/suppliers', { method: 'POST', body: data, token })
}
export async function updateSupplier(id: number, data: Supplier, token?: string) {
  return apiFetch<Supplier>(`/api/suppliers/${id}`, { method: 'PUT', body: data, token })
}
export async function deleteSupplier(id: number, token?: string) {
  return apiFetch<void>(`/api/suppliers/${id}`, { method: 'DELETE', token })
}

// Customer CRUD
export async function createCustomer(data: Customer, token?: string) {
  return apiFetch<Customer>('/api/customers', { method: 'POST', body: data, token })
}
export async function updateCustomer(id: number, data: Customer, token?: string) {
  return apiFetch<Customer>(`/api/customers/${id}`, { method: 'PUT', body: data, token })
}
export async function deleteCustomer(id: number, token?: string) {
  return apiFetch<void>(`/api/customers/${id}`, { method: 'DELETE', token })
}

// Stock Movements
export interface StockMovement {
  id?: number
  product: Product
  warehouse: Warehouse
  quantity: number
  type: 'IN' | 'OUT'
  reference?: string
  notes?: string
  movementDate: string
  createdAt: string
}

export interface MonthlyReport {
  year: number
  month: number
  monthName: string
  totalStockIn: number
  totalStockOut: number
  netMovement: number
  totalTransactions: number
  movements: StockMovement[]
}

export async function fetchStockMovements(token?: string) {
  return apiFetch<StockMovement[]>('/api/stock-movements', { token })
}

export async function createStockMovement(data: { productId: number; warehouseId: number; quantity: number; type: 'IN' | 'OUT'; reference?: string; notes?: string }, token?: string) {
  return apiFetch<StockMovement>('/api/stock-movements', { method: 'POST', body: data, token })
}

export async function fetchMonthlyReport(year?: number, month?: number, token?: string) {
  const params = year && month ? `?year=${year}&month=${month}` : ''
  return apiFetch<MonthlyReport>(`/api/stock-movements/monthly-report${params}`, { token })
}

export async function deleteStockMovement(id: number, token?: string) {
  return apiFetch<void>(`/api/stock-movements/${id}`, { method: 'DELETE', token })
}

// Stock Transfers
export interface StockTransfer {
  id?: number
  product: Product
  fromWarehouse: Warehouse
  toWarehouse: Warehouse
  quantity: number
  status: 'PENDING' | 'IN_TRANSIT' | 'COMPLETED' | 'CANCELLED'
  reference?: string
  notes?: string
  transferDate: string
  createdAt: string
}

export async function fetchStockTransfers(token?: string) {
  return apiFetch<StockTransfer[]>('/api/stock-transfers', { token })
}

export async function createStockTransfer(data: { productId: number; fromWarehouseId: number; toWarehouseId: number; quantity: number; reference?: string; notes?: string }, token?: string) {
  return apiFetch<StockTransfer>('/api/stock-transfers', { method: 'POST', body: data, token })
}

export async function deleteStockTransfer(id: number, token?: string) {
  return apiFetch<void>(`/api/stock-transfers/${id}`, { method: 'DELETE', token })
}

// Stock Adjustments
export interface StockAdjustment {
  id?: number
  productId: number
  warehouseId: number
  delta: number
  reason: string
  reference?: string
  adjustedAt: string
}

export async function fetchStockAdjustments(token?: string) {
  return apiFetch<StockAdjustment[]>('/api/stock-adjustments', { token })
}

export async function createStockAdjustment(data: { productId: number; warehouseId: number; delta: number; reason: string; reference?: string }, token?: string) {
  return apiFetch<StockAdjustment>('/api/stock-adjustments', { method: 'POST', body: data, token })
}

export async function deleteStockAdjustment(id: number, token?: string) {
  return apiFetch<void>(`/api/stock-adjustments/${id}`, { method: 'DELETE', token })
}
