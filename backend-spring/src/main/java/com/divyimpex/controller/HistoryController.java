package com.divyimpex.controller;

import com.divyimpex.dto.ApiResponse;
import com.divyimpex.entity.History;
import com.divyimpex.service.HistoryService;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/histories")
public class HistoryController {

    private final HistoryService historyService;

    public HistoryController(HistoryService historyService) {
        this.historyService = historyService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'WORKER')")
    public ApiResponse<List<History>> getAll() {
        return ApiResponse.ok(historyService.getAll());
    }

    @GetMapping("/diamond")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'WORKER')")
    public ApiResponse<List<History>> getDiamondHistory(@RequestParam("query") String query) {
        return ApiResponse.ok(historyService.getDiamondHistory(query));
    }
}
