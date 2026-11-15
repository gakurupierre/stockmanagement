package com.stockmanagement.stockmanagement.controller;

import java.util.List;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import com.stockmanagement.stockmanagement.model.AuditLog;
import com.stockmanagement.stockmanagement.repository.AuditLogRepository;

@RestController
@RequestMapping("/api/audit-logs")
@Tag(name = "Audit Logs", description = "View system audit logs for tracking changes") 
@SecurityRequirement(name = "bearerAuth")
public class AuditLogController {

    private final AuditLogRepository repo;

    public AuditLogController(AuditLogRepository repo) { this.repo = repo; }

    @GetMapping
    @Operation(summary = "Get all audit logs", description = "Retrieve all system audit logs")
    @ApiResponse(responseCode = "200", description = "Audit logs retrieved successfully")
    public List<AuditLog> getAll() { return repo.findAll(); }
}
