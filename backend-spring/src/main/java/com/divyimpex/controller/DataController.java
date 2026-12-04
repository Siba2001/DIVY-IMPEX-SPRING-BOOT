package com.divyimpex.controller;

import com.divyimpex.dto.ApiResponse;
import com.divyimpex.service.CompanyService;
import com.divyimpex.service.DiamondService;
import com.divyimpex.service.DiamondStatusService;
import com.divyimpex.service.DispatchService;
import com.divyimpex.service.HistoryService;
import com.divyimpex.service.WorkerService;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/data")
public class DataController {

    private final CompanyService companyService;
    private final WorkerService workerService;
    private final DiamondService diamondService;
    private final DiamondStatusService diamondStatusService;
    private final HistoryService historyService;
    private final DispatchService dispatchService;

    public DataController(CompanyService companyService,
                          WorkerService workerService,
                          DiamondService diamondService,
                          DiamondStatusService diamondStatusService,
                          HistoryService historyService,
                          DispatchService dispatchService) {
        this.companyService = companyService;
        this.workerService = workerService;
        this.diamondService = diamondService;
        this.diamondStatusService = diamondStatusService;
        this.historyService = historyService;
        this.dispatchService = dispatchService;
    }

    @GetMapping("/initial")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'WORKER')")
    public ApiResponse<Map<String, Object>> getInitialData() {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("companies", companyService.getAll());
        data.put("workers", workerService.getAll());
        data.put("diamonds", diamondService.getAll());
        data.put("statuses", diamondStatusService.getAll());
        data.put("histories", historyService.getAll());
        data.put("dispatches", dispatchService.getAll());
        return ApiResponse.ok(data);
    }
}
