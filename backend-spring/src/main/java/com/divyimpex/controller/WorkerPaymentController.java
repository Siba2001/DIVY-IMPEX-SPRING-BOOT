package com.divyimpex.controller;

import com.divyimpex.dto.ApiResponse;
import com.divyimpex.entity.WorkerRateHistory;
import com.divyimpex.security.UserPrincipal;
import com.divyimpex.service.WorkerPaymentService;
import java.util.List;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/worker-payments")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
public class WorkerPaymentController {

    private final WorkerPaymentService workerPaymentService;

    public WorkerPaymentController(WorkerPaymentService workerPaymentService) {
        this.workerPaymentService = workerPaymentService;
    }

    @GetMapping("/summary")
    public ApiResponse<Map<String, Object>> getSummary() {
        return ApiResponse.ok(workerPaymentService.getDashboardSummary());
    }

    @GetMapping("/worker/{workerId}/pending")
    public ApiResponse<Map<String, Object>> getPendingForWorker(@PathVariable String workerId) {
        return ApiResponse.ok(workerPaymentService.getPendingDepositsForWorker(workerId));
    }

    @PostMapping("/pay")
    public ApiResponse<Map<String, Object>> makePayment(@RequestBody Map<String, Object> body,
                                                        @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(workerPaymentService.makePayment(body, principal));
    }

    @GetMapping("/history")
    public ApiResponse<List<Map<String, Object>>> getHistory(
            @RequestParam(required = false) String workerId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate) {
        return ApiResponse.ok(workerPaymentService.getPaymentHistory(workerId, status, fromDate, toDate));
    }

    @GetMapping("/history/{paymentId}")
    public ApiResponse<Map<String, Object>> getPaymentDetails(@PathVariable String paymentId) {
        return ApiResponse.ok(workerPaymentService.getPaymentDetails(paymentId));
    }

    @GetMapping("/worker/{workerId}/rates")
    public ApiResponse<List<WorkerRateHistory>> getWorkerRateHistory(@PathVariable String workerId) {
        return ApiResponse.ok(workerPaymentService.getWorkerRateHistory(workerId));
    }
}
