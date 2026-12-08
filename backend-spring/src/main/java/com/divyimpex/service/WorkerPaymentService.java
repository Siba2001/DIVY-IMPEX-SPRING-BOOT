package com.divyimpex.service;

import com.divyimpex.entity.Diamond;
import com.divyimpex.entity.Worker;
import com.divyimpex.entity.WorkerDepositEarning;
import com.divyimpex.entity.WorkerPayment;
import com.divyimpex.entity.WorkerRateHistory;
import com.divyimpex.entity.WorkerShapeRate;
import com.divyimpex.repository.DiamondRepository;
import com.divyimpex.repository.WorkerDepositEarningRepository;
import com.divyimpex.repository.WorkerPaymentRepository;
import com.divyimpex.repository.WorkerRateHistoryRepository;
import com.divyimpex.repository.WorkerRepository;
import com.divyimpex.repository.WorkerShapeRateRepository;
import com.divyimpex.security.UserPrincipal;
import com.divyimpex.util.DateTimeUtil;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkerPaymentService {

    private static final Set<String> EXCLUDED_STATUSES = Set.of("REWORK", "WORKER RETURN");
    private static final Set<String> ELIGIBLE_STATUSES = Set.of("DEPOSITED", "COMPLETED", "VERIFIED", "RETURNED");

    private final WorkerRepository workerRepository;
    private final DiamondRepository diamondRepository;
    private final WorkerDepositEarningRepository earningRepository;
    private final WorkerPaymentRepository paymentRepository;
    private final WorkerRateHistoryRepository rateHistoryRepository;
    private final WorkerShapeRateRepository shapeRateRepository;
    private final DateTimeUtil dateTimeUtil;

    public WorkerPaymentService(WorkerRepository workerRepository,
                                DiamondRepository diamondRepository,
                                WorkerDepositEarningRepository earningRepository,
                                WorkerPaymentRepository paymentRepository,
                                WorkerRateHistoryRepository rateHistoryRepository,
                                WorkerShapeRateRepository shapeRateRepository,
                                DateTimeUtil dateTimeUtil) {
        this.workerRepository = workerRepository;
        this.diamondRepository = diamondRepository;
        this.earningRepository = earningRepository;
        this.paymentRepository = paymentRepository;
        this.rateHistoryRepository = rateHistoryRepository;
        this.shapeRateRepository = shapeRateRepository;
        this.dateTimeUtil = dateTimeUtil;
    }

    /**
     * Synchronizes a diamond's deposit earning record without altering any existing Deposit/QC business logic.
     * Only diamonds that were deposited and are NOT REWORK or WORKER RETURN are eligible.
     */
    @Transactional
    public void syncDiamondDeposit(Diamond diamond) {
        if (diamond == null || diamond.getId() == null) {
            return;
        }
        String status = str(diamond.getStatus()).trim().toUpperCase(Locale.ROOT);
        Optional<WorkerDepositEarning> existingOpt = earningRepository.findByDiamondId(diamond.getId());

        // Never modify already-settled (PAID) deposit records
        if (existingOpt.isPresent() && "PAID".equalsIgnoreCase(existingOpt.get().getSettlementStatus())) {
            return;
        }

        // Exclude REWORK and WORKER RETURN (and diamonds not yet deposited/completed)
        boolean isEligibleStatus = ELIGIBLE_STATUSES.contains(status);
        boolean isExcluded = EXCLUDED_STATUSES.contains(status) || !isEligibleStatus;

        if (isExcluded) {
            if (existingOpt.isPresent() && "UNPAID".equalsIgnoreCase(existingOpt.get().getSettlementStatus())) {
                WorkerDepositEarning e = existingOpt.get();
                e.setSettlementStatus("VOIDED");
                earningRepository.save(e);
            }
            return;
        }

        String workerId = str(diamond.getAssignedWorkerId()).trim();
        if (workerId.isEmpty()) {
            return;
        }

        Worker worker = workerRepository.findById(workerId).orElse(null);
        if (worker == null) {
            return;
        }

        String shape = str(diamond.getShape()).trim();
        BigDecimal depositedWeight = diamond.getWeight() != null
                ? diamond.getWeight().setScale(4, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(4, RoundingMode.HALF_UP);
        List<WorkerShapeRate> shapeRates = shapeRateRepository.findByWorkerIdOrderByShapeAsc(workerId);
        BigDecimal shapeMatchedRate = resolveShapeRateOnly(shape, shapeRates);
        BigDecimal currentRate = shapeMatchedRate != null
                ? shapeMatchedRate
                : (worker.getPaymentRate() != null
                        ? worker.getPaymentRate().setScale(2, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        String depositedDate = (diamond.getDepositedDate() != null && !diamond.getDepositedDate().isBlank())
                ? diamond.getDepositedDate()
                : ((diamond.getVerifiedDate() != null && !diamond.getVerifiedDate().isBlank())
                        ? diamond.getVerifiedDate()
                        : dateTimeUtil.now().isoDate());

        if (existingOpt.isPresent()) {
            WorkerDepositEarning e = existingOpt.get();
            e.setWorkerId(workerId);
            e.setBarcode(diamond.getBarcode());
            e.setShape(shape);
            e.setDepositedDate(depositedDate);
            e.setDepositedWeight(depositedWeight);
            if ("VOIDED".equalsIgnoreCase(e.getSettlementStatus())) {
                e.setAppliedRate(currentRate);
                e.setSettlementStatus("UNPAID");
            } else if (shapeMatchedRate != null) {
                // Always apply matching shape-wise rate on UNPAID deposits
                e.setAppliedRate(shapeMatchedRate);
            } else if ((e.getAppliedRate() == null || e.getAppliedRate().compareTo(BigDecimal.ZERO) == 0)
                    && currentRate.compareTo(BigDecimal.ZERO) > 0) {
                e.setAppliedRate(currentRate);
            }
            BigDecimal rate = e.getAppliedRate() != null ? e.getAppliedRate() : currentRate;
            e.setEarningAmount(depositedWeight.multiply(rate).setScale(2, RoundingMode.HALF_UP));
            earningRepository.save(e);
        } else {
            WorkerDepositEarning e = new WorkerDepositEarning();
            e.setId("wde-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4));
            e.setWorkerId(workerId);
            e.setDiamondId(diamond.getId());
            e.setBarcode(diamond.getBarcode());
            e.setShape(shape);
            e.setDepositedDate(depositedDate);
            e.setDepositedWeight(depositedWeight);
            e.setAppliedRate(currentRate);
            e.setEarningAmount(depositedWeight.multiply(currentRate).setScale(2, RoundingMode.HALF_UP));
            e.setSettlementStatus("UNPAID");
            earningRepository.save(e);
        }
    }

    @Transactional
    public void syncAllEligibleDeposits() {
        List<Diamond> diamonds = diamondRepository.findAll();
        for (Diamond d : diamonds) {
            String st = str(d.getStatus()).trim().toUpperCase(Locale.ROOT);
            if (ELIGIBLE_STATUSES.contains(st) || earningRepository.findByDiamondId(d.getId()).isPresent()) {
                syncDiamondDeposit(d);
            }
        }
    }

    @Transactional
    public Map<String, Object> getDashboardSummary() {
        syncAllEligibleDeposits();

        List<Worker> workers = workerRepository.findAll();
        List<WorkerDepositEarning> unpaidEarnings = earningRepository.findBySettlementStatus("UNPAID");
        List<WorkerPayment> allPayments = paymentRepository.findAllByOrderByCreatedAtDesc();

        List<WorkerShapeRate> allShapeRates = shapeRateRepository.findAll();
        Map<String, List<WorkerShapeRate>> shapeRatesByWorker = allShapeRates.stream()
                .collect(Collectors.groupingBy(WorkerShapeRate::getWorkerId));

        Map<String, List<WorkerDepositEarning>> unpaidByWorker = unpaidEarnings.stream()
                .collect(Collectors.groupingBy(WorkerDepositEarning::getWorkerId));
        Map<String, List<WorkerPayment>> paymentsByWorker = allPayments.stream()
                .collect(Collectors.groupingBy(WorkerPayment::getWorkerId));

        BigDecimal totalPendingWeight = BigDecimal.ZERO;
        BigDecimal totalPayableAmount = BigDecimal.ZERO;
        BigDecimal totalPaidAmount = BigDecimal.ZERO;
        int workersWithPending = 0;

        List<Map<String, Object>> workerRows = new ArrayList<>();
        for (Worker w : workers) {
            List<WorkerDepositEarning> wUnpaid = unpaidByWorker.getOrDefault(w.getId(), List.of());
            List<WorkerPayment> wPayments = paymentsByWorker.getOrDefault(w.getId(), List.of());

            BigDecimal pendingWeight = wUnpaid.stream()
                    .map(WorkerDepositEarning::getDepositedWeight)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(4, RoundingMode.HALF_UP);
            BigDecimal payableAmount = wUnpaid.stream()
                    .map(WorkerDepositEarning::getEarningAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal paidAmount = wPayments.stream()
                    .map(WorkerPayment::getTotalPaidAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            if (pendingWeight.compareTo(BigDecimal.ZERO) > 0) {
                workersWithPending++;
            }
            totalPendingWeight = totalPendingWeight.add(pendingWeight);
            totalPayableAmount = totalPayableAmount.add(payableAmount);
            totalPaidAmount = totalPaidAmount.add(paidAmount);

            WorkerPayment lastPayment = wPayments.isEmpty() ? null : wPayments.get(0);
            String paymentStatus = pendingWeight.compareTo(BigDecimal.ZERO) > 0
                    ? "PENDING"
                    : (paidAmount.compareTo(BigDecimal.ZERO) > 0 ? "PAID" : "NO DEPOSITS");

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("workerId", w.getId());
            row.put("employeeId", w.getEmployeeId());
            row.put("workerName", w.getName());
            row.put("department", w.getDepartment());
            row.put("phone", w.getPhone());
            row.put("workerStatus", w.getStatus());
            row.put("paymentRate", w.getPaymentRate() != null ? w.getPaymentRate().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            row.put("shapeRates", shapeRatesByWorker.getOrDefault(w.getId(), List.of()).stream()
                    .sorted(Comparator.comparing(WorkerShapeRate::getShape))
                    .toList());
            row.put("pendingDepositsCount", wUnpaid.size());
            row.put("pendingWeight", pendingWeight);
            row.put("payableAmount", payableAmount);
            row.put("totalPaidAmount", paidAmount);
            row.put("lastPaymentDate", lastPayment != null ? lastPayment.getPaymentDate() : null);
            row.put("lastPaymentCycle", lastPayment != null ? lastPayment.getPaymentCycle() : 0);
            row.put("paymentStatus", paymentStatus);
            workerRows.add(row);
        }

        workerRows.sort(Comparator.comparing((Map<String, Object> r) -> (BigDecimal) r.get("payableAmount")).reversed()
                .thenComparing(r -> String.valueOf(r.get("workerName"))));

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalPendingWeight", totalPendingWeight.setScale(4, RoundingMode.HALF_UP));
        summary.put("totalPayableAmount", totalPayableAmount.setScale(2, RoundingMode.HALF_UP));
        summary.put("totalPaidAmount", totalPaidAmount.setScale(2, RoundingMode.HALF_UP));
        summary.put("workersWithPending", workersWithPending);
        summary.put("workers", workerRows);
        return summary;
    }

    @Transactional
    public Map<String, Object> getPendingDepositsForWorker(String workerId) {
        syncAllEligibleDeposits();

        Worker worker = workerRepository.findById(workerId)
                .orElseThrow(() -> new IllegalArgumentException("Worker not found: " + workerId));

        List<WorkerDepositEarning> unpaid = earningRepository.findByWorkerIdAndSettlementStatusOrderByDepositedDateAsc(workerId, "UNPAID");
        BigDecimal totalWeight = unpaid.stream()
                .map(WorkerDepositEarning::getDepositedWeight)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(4, RoundingMode.HALF_UP);
        BigDecimal totalAmount = unpaid.stream()
                .map(WorkerDepositEarning::getEarningAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("workerId", worker.getId());
        result.put("employeeId", worker.getEmployeeId());
        result.put("workerName", worker.getName());
        result.put("currentRate", worker.getPaymentRate());
        result.put("nextCycle", paymentRepository.findMaxCycleByWorkerId(workerId) + 1);
        result.put("pendingDepositsCount", unpaid.size());
        result.put("totalPendingWeight", totalWeight);
        result.put("totalPayableAmount", totalAmount);
        result.put("deposits", unpaid);
        return result;
    }

    @Transactional
    public Map<String, Object> makePayment(Map<String, Object> data, UserPrincipal principal) {
        syncAllEligibleDeposits();

        String workerId = str(data.get("workerId")).trim();
        if (workerId.isEmpty()) {
            throw new IllegalArgumentException("Worker ID is required.");
        }
        Worker worker = workerRepository.findById(workerId)
                .orElseThrow(() -> new IllegalArgumentException("Worker not found."));

        String paymentMethod = str(data.get("paymentMethod")).trim();
        if (paymentMethod.isEmpty()) {
            throw new IllegalArgumentException("Payment method is required.");
        }
        String paymentDate = str(data.get("paymentDate")).trim();
        if (paymentDate.isEmpty()) {
            paymentDate = dateTimeUtil.now().isoDate();
        }
        String transactionReference = str(data.get("transactionReference")).trim();
        String remarks = str(data.get("remarks")).trim();

        // Pessimistic lock prevents concurrent duplicate settlement of the same deposits
        List<WorkerDepositEarning> unpaid = earningRepository.lockUnpaidByWorkerId(workerId);
        if (unpaid.isEmpty()) {
            throw new IllegalStateException("No pending deposited diamonds available for payment.");
        }

        BigDecimal totalWeight = unpaid.stream()
                .map(WorkerDepositEarning::getDepositedWeight)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(4, RoundingMode.HALF_UP);
        BigDecimal totalAmount = unpaid.stream()
                .map(WorkerDepositEarning::getEarningAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        if (totalWeight.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException("Pending deposited weight must be greater than zero.");
        }
        if (totalAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payable amount is 0. Please set a payment rate per carat for this worker first.");
        }

        Set<String> appliedRates = new LinkedHashSet<>();
        for (WorkerDepositEarning e : unpaid) {
            String rateStr = e.getAppliedRate().setScale(2, RoundingMode.HALF_UP).toPlainString() + "/ct";
            String sh = str(e.getShape()).trim();
            appliedRates.add(sh.isEmpty() ? rateStr : (sh + ": " + rateStr));
        }
        String ratesSummary = String.join(", ", appliedRates);
        if (ratesSummary.length() > 255) {
            ratesSummary = ratesSummary.substring(0, 252) + "...";
        }

        int cycle = paymentRepository.findMaxCycleByWorkerId(workerId) + 1;
        String paidBy = (principal != null && !str(principal.getName()).isEmpty())
                ? principal.getName()
                : "Admin/Supervisor";

        WorkerPayment payment = new WorkerPayment();
        payment.setId("PAY-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase(Locale.ROOT));
        payment.setWorkerId(worker.getId());
        payment.setWorkerName(worker.getName());
        payment.setPaymentCycle(cycle);
        payment.setTotalDepositsCount(unpaid.size());
        payment.setTotalSettledWeight(totalWeight);
        payment.setAppliedRatesSummary(ratesSummary);
        payment.setTotalPaidAmount(totalAmount);
        payment.setPaymentDate(paymentDate);
        payment.setPaymentMethod(paymentMethod);
        payment.setTransactionReference(transactionReference);
        payment.setRemarks(remarks);
        payment.setPaymentStatus("PAID");
        payment.setPaidBy(paidBy);

        paymentRepository.save(payment);

        for (WorkerDepositEarning e : unpaid) {
            e.setSettlementStatus("PAID");
            e.setPaymentId(payment.getId());
            earningRepository.save(e);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("payment", payment);
        response.put("deposits", unpaid);
        return response;
    }

    public List<Map<String, Object>> getPaymentHistory(String workerId, String status, String fromDate, String toDate) {
        List<WorkerPayment> payments = (workerId != null && !workerId.isBlank())
                ? paymentRepository.findByWorkerIdOrderByPaymentCycleDesc(workerId.trim())
                : paymentRepository.findAllByOrderByCreatedAtDesc();

        return payments.stream()
                .filter(p -> status == null || status.isBlank() || status.equalsIgnoreCase(p.getPaymentStatus()))
                .filter(p -> fromDate == null || fromDate.isBlank() || p.getPaymentDate().compareTo(fromDate.trim()) >= 0)
                .filter(p -> toDate == null || toDate.isBlank() || p.getPaymentDate().compareTo(toDate.trim()) <= 0)
                .map(p -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", p.getId());
                    item.put("workerId", p.getWorkerId());
                    item.put("workerName", p.getWorkerName());
                    item.put("paymentCycle", p.getPaymentCycle());
                    item.put("totalDepositsCount", p.getTotalDepositsCount());
                    item.put("totalSettledWeight", p.getTotalSettledWeight());
                    item.put("appliedRatesSummary", p.getAppliedRatesSummary());
                    item.put("totalPaidAmount", p.getTotalPaidAmount());
                    item.put("paymentDate", p.getPaymentDate());
                    item.put("paymentMethod", p.getPaymentMethod());
                    item.put("transactionReference", p.getTransactionReference());
                    item.put("remarks", p.getRemarks());
                    item.put("paymentStatus", p.getPaymentStatus());
                    item.put("paidBy", p.getPaidBy());
                    item.put("deposits", earningRepository.findByPaymentIdOrderByDepositedDateAsc(p.getId()));
                    return item;
                })
                .toList();
    }

    public Map<String, Object> getPaymentDetails(String paymentId) {
        WorkerPayment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment record not found: " + paymentId));
        List<WorkerDepositEarning> deposits = earningRepository.findByPaymentIdOrderByDepositedDateAsc(paymentId);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("payment", payment);
        res.put("deposits", deposits);
        return res;
    }

    public List<WorkerRateHistory> getWorkerRateHistory(String workerId) {
        return rateHistoryRepository.findByWorkerIdOrderByEffectiveFromDesc(workerId);
    }

    public List<WorkerShapeRate> getWorkerShapeRates(String workerId) {
        return shapeRateRepository.findByWorkerIdOrderByShapeAsc(workerId);
    }

    @Transactional
    public Map<String, Object> saveWorkerShapeRates(String workerId,
                                                    List<Map<String, Object>> ratesList,
                                                    UserPrincipal principal) {
        Worker worker = workerRepository.findById(workerId)
                .orElseThrow(() -> new IllegalArgumentException("Worker not found: " + workerId));

        String updatedBy = (principal != null && !str(principal.getName()).isEmpty())
                ? principal.getName()
                : "Admin/Supervisor";

        if (ratesList != null) {
            for (Map<String, Object> entry : ratesList) {
                String shape = str(entry.get("shape")).trim();
                if (shape.isEmpty()) {
                    continue;
                }
                BigDecimal rate = parseDecimal(entry.get("ratePerCarat"));
                Optional<WorkerShapeRate> existingOpt =
                        shapeRateRepository.findByWorkerIdAndShapeIgnoreCase(workerId, shape);

                if (rate == null || rate.compareTo(BigDecimal.ZERO) <= 0) {
                    existingOpt.ifPresent(shapeRateRepository::delete);
                    continue;
                }

                WorkerShapeRate sr = existingOpt.orElseGet(() -> {
                    WorkerShapeRate created = new WorkerShapeRate();
                    created.setId("wsr-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4));
                    created.setWorkerId(workerId);
                    return created;
                });
                sr.setShape(shape);
                sr.setRatePerCarat(rate.setScale(2, RoundingMode.HALF_UP));
                sr.setUpdatedBy(updatedBy);
                sr.setUpdatedAt(java.time.LocalDateTime.now());
                shapeRateRepository.save(sr);
            }
        }

        // Recalculate UNPAID deposits for this worker using the updated shape rates (never modify PAID history)
        List<WorkerShapeRate> latestShapeRates = shapeRateRepository.findByWorkerIdOrderByShapeAsc(workerId);
        List<WorkerDepositEarning> unpaid = earningRepository
                .findByWorkerIdAndSettlementStatusOrderByDepositedDateAsc(workerId, "UNPAID");

        for (WorkerDepositEarning e : unpaid) {
            String shape = str(e.getShape()).trim();
            if (shape.isEmpty() && e.getDiamondId() != null) {
                shape = diamondRepository.findById(e.getDiamondId())
                        .map(d -> str(d.getShape()).trim())
                        .orElse("");
                e.setShape(shape);
            }
            BigDecimal newRate = resolveRateForDiamond(worker, shape, latestShapeRates);
            e.setAppliedRate(newRate);
            BigDecimal weight = e.getDepositedWeight() != null
                    ? e.getDepositedWeight()
                    : BigDecimal.ZERO.setScale(4, RoundingMode.HALF_UP);
            e.setEarningAmount(weight.multiply(newRate).setScale(2, RoundingMode.HALF_UP));
            earningRepository.save(e);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("workerId", workerId);
        result.put("shapeRates", latestShapeRates);
        result.put("recalculatedUnpaidCount", unpaid.size());
        return result;
    }

    private BigDecimal resolveShapeRateOnly(String shape, List<WorkerShapeRate> shapeRates) {
        String cleanShape = str(shape).trim();
        if (!cleanShape.isEmpty() && shapeRates != null) {
            for (WorkerShapeRate sr : shapeRates) {
                if (cleanShape.equalsIgnoreCase(str(sr.getShape()).trim())
                        && sr.getRatePerCarat() != null
                        && sr.getRatePerCarat().compareTo(BigDecimal.ZERO) > 0) {
                    return sr.getRatePerCarat().setScale(2, RoundingMode.HALF_UP);
                }
            }
            // Prefix fallback for minor trailing-letter typos (e.g. "Emeral" -> "Emerald")
            if (cleanShape.length() >= 4) {
                String lower = cleanShape.toLowerCase(Locale.ROOT);
                for (WorkerShapeRate sr : shapeRates) {
                    String cfg = str(sr.getShape()).trim().toLowerCase(Locale.ROOT);
                    if (!cfg.isEmpty()
                            && (cfg.startsWith(lower) || lower.startsWith(cfg))
                            && sr.getRatePerCarat() != null
                            && sr.getRatePerCarat().compareTo(BigDecimal.ZERO) > 0) {
                        return sr.getRatePerCarat().setScale(2, RoundingMode.HALF_UP);
                    }
                }
            }
        }
        return null;
    }

    private BigDecimal resolveRateForDiamond(Worker worker, String shape, List<WorkerShapeRate> shapeRates) {
        BigDecimal shapeMatched = resolveShapeRateOnly(shape, shapeRates);
        if (shapeMatched != null) {
            return shapeMatched;
        }
        return worker.getPaymentRate() != null
                ? worker.getPaymentRate().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal parseDecimal(Object val) {
        if (val == null) return null;
        String s = String.valueOf(val).trim();
        if (s.isEmpty()) return null;
        try {
            return new BigDecimal(s);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private String str(Object obj) {
        return obj != null ? String.valueOf(obj) : "";
    }
}
