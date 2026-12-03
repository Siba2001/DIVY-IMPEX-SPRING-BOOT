package com.divyimpex.controller;

import com.divyimpex.dto.ApiResponse;
import com.divyimpex.service.DispatchService;
import java.util.List;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dispatches")
public class DispatchController {

    private final DispatchService dispatchService;

    public DispatchController(DispatchService dispatchService) {
        this.dispatchService = dispatchService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'WORKER')")
    public ApiResponse<List<Map<String, Object>>> getAll() {
        return ApiResponse.ok(dispatchService.getAll());
    }

    @PostMapping("/submit")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ApiResponse<Map<String, Object>> submitDiamondsToCompany(@RequestBody Map<String, Object> body) {
        return ApiResponse.ok(dispatchService.submitDiamondsToCompany(body));
    }
}
