package com.divyimpex.controller;

import com.divyimpex.dto.ApiResponse;
import com.divyimpex.entity.DiamondStatus;
import com.divyimpex.service.DiamondStatusService;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/statuses")
public class StatusController {

    private final DiamondStatusService diamondStatusService;

    public StatusController(DiamondStatusService diamondStatusService) {
        this.diamondStatusService = diamondStatusService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'WORKER')")
    public ApiResponse<List<DiamondStatus>> getAll() {
        return ApiResponse.ok(diamondStatusService.getAll());
    }
}
