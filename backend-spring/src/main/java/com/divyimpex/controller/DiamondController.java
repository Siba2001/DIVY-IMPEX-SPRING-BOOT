package com.divyimpex.controller;

import com.divyimpex.dto.ApiResponse;
import com.divyimpex.entity.Diamond;
import com.divyimpex.security.UserPrincipal;
import com.divyimpex.service.DiamondService;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/diamonds")
public class DiamondController {

    private final DiamondService diamondService;

    public DiamondController(DiamondService diamondService) {
        this.diamondService = diamondService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'WORKER')")
    public ApiResponse<List<Diamond>> getAll(@RequestParam(required = false) Integer statusId,
                                             @RequestParam(required = false) String status) {
        if (statusId != null) {
            return ApiResponse.ok(diamondService.getByStatusId(statusId));
        }
        if (status != null && !status.isBlank()) {
            return ApiResponse.ok(diamondService.getByStatus(status));
        }
        return ApiResponse.ok(diamondService.getAll());
    }

    @GetMapping("/paged")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'WORKER')")
    public ApiResponse<Page<Diamond>> getPaged(@RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "50") int size,
                                               @RequestParam(required = false) String status,
                                               @RequestParam(required = false) String companyId) {
        return ApiResponse.ok(diamondService.getPaged(page, size, status, companyId));
    }

    @GetMapping("/barcode/{barcode}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'WORKER')")
    public ApiResponse<Diamond> getByBarcode(@PathVariable String barcode) {
        return ApiResponse.ok(diamondService.getByBarcode(barcode));
    }

    @PostMapping("/receive-batch")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ApiResponse<List<Diamond>> receiveDiamondsBatch(@RequestBody Map<String, Object> body) {
        return ApiResponse.ok(diamondService.receiveDiamondsBatch(body));
    }

    @PutMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ApiResponse<Diamond> updateDiamond(@RequestBody Map<String, Object> body) {
        return ApiResponse.ok(diamondService.updateDiamond(body));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ApiResponse<Diamond> updateDiamondById(@PathVariable String id, @RequestBody Map<String, Object> body) {
        if (!body.containsKey("id")) {
            body.put("id", id);
        }
        return ApiResponse.ok(diamondService.updateDiamond(body));
    }

    @PostMapping({"/assign", "/assign-batch"})
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ApiResponse<Map<String, Object>> assignDiamondsBatch(@RequestBody Map<String, Object> body) {
        return ApiResponse.ok(diamondService.assignDiamondsBatch(body));
    }

    @PostMapping("/start-work")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'WORKER')")
    public ApiResponse<Diamond> startWork(@RequestBody Map<String, Object> body,
                                          @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(diamondService.startWork(body, principal));
    }

    @PostMapping("/complete-work")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'WORKER')")
    public ApiResponse<Diamond> markWorkCompleted(@RequestBody Map<String, Object> body,
                                                  @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(diamondService.markWorkCompleted(body, principal));
    }

    @PostMapping("/deposit")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'WORKER')")
    public ApiResponse<Diamond> depositDiamond(@RequestBody Map<String, Object> body,
                                               @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(diamondService.depositDiamond(body, principal));
    }

    @PostMapping("/verify")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ApiResponse<Diamond> verifyDiamond(@RequestBody Map<String, Object> body) {
        return ApiResponse.ok(diamondService.verifyDiamond(body));
    }

    @PostMapping("/return-unworkable")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ApiResponse<Diamond> returnUnworkableDiamond(@RequestBody Map<String, Object> body) {
        return ApiResponse.ok(diamondService.returnUnworkableDiamond(body));
    }
}
