package com.divyimpex.service;

import com.divyimpex.entity.Worker;
import com.divyimpex.entity.WorkerRateHistory;
import com.divyimpex.repository.DiamondRepository;
import com.divyimpex.repository.WorkerDepositEarningRepository;
import com.divyimpex.repository.WorkerPaymentRepository;
import com.divyimpex.repository.WorkerRateHistoryRepository;
import com.divyimpex.repository.WorkerRepository;
import com.divyimpex.repository.WorkerShapeRateRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkerService {

    private final WorkerRepository workerRepository;
    private final WorkerRateHistoryRepository rateHistoryRepository;
    private final DiamondRepository diamondRepository;
    private final WorkerDepositEarningRepository earningRepository;
    private final WorkerPaymentRepository paymentRepository;
    private final WorkerShapeRateRepository shapeRateRepository;

    public WorkerService(WorkerRepository workerRepository,
                         WorkerRateHistoryRepository rateHistoryRepository,
                         DiamondRepository diamondRepository,
                         WorkerDepositEarningRepository earningRepository,
                         WorkerPaymentRepository paymentRepository,
                         WorkerShapeRateRepository shapeRateRepository) {
        this.workerRepository = workerRepository;
        this.rateHistoryRepository = rateHistoryRepository;
        this.diamondRepository = diamondRepository;
        this.earningRepository = earningRepository;
        this.paymentRepository = paymentRepository;
        this.shapeRateRepository = shapeRateRepository;
    }

    public List<Worker> getAll() {
        return workerRepository.findAll();
    }

    public Worker getById(String id) {
        return workerRepository.findById(id).orElse(null);
    }

    @Transactional
    public Worker addWorker(Map<String, Object> data) {
        String employeeId = str(data.get("employeeId")).trim();
        String name = str(data.get("name")).trim();
        String phone = cleanPhone(data.get("phone"));

        if (!employeeId.isEmpty()) {
            Optional<Worker> byEmp = workerRepository.findByEmployeeIdIgnoreCase(employeeId);
            if (byEmp.isPresent()) return byEmp.get();
        }
        if (!phone.isEmpty() && !name.isEmpty()) {
            Optional<Worker> byPhoneName = workerRepository.findByPhoneAndNameIgnoreCase(phone, name);
            if (byPhoneName.isPresent()) return byPhoneName.get();
        }

        BigDecimal paymentRate = parseRate(data.get("paymentRate"));

        Worker worker = new Worker();
        String id = str(data.get("id")).trim();
        worker.setId(id.isEmpty() ? "w-" + System.currentTimeMillis() : id);
        if (employeeId.isEmpty()) {
            String ts = String.valueOf(System.currentTimeMillis());
            employeeId = "EMP-" + ts.substring(Math.max(0, ts.length() - 3));
        }
        worker.setEmployeeId(employeeId);
        worker.setName(name);
        String dept = str(data.get("department")).trim();
        worker.setDepartment(dept.isEmpty() ? "General" : dept);
        worker.setPhone(phone);
        String status = str(data.get("status")).trim();
        worker.setStatus(status.isEmpty() ? "ACTIVE" : status);
        worker.setPaymentRate(paymentRate);

        Worker saved = workerRepository.save(worker);
        recordRateHistory(saved.getId(), paymentRate, str(data.get("updatedBy")).trim(), "Initial worker rate");
        return saved;
    }

    @Transactional
    public Worker updateWorker(String id, Map<String, Object> data) {
        Worker existing = workerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Worker not found"));

        if (data.containsKey("employeeId")) existing.setEmployeeId(str(data.get("employeeId")).trim());
        if (data.containsKey("name")) existing.setName(str(data.get("name")).trim());
        if (data.containsKey("department")) existing.setDepartment(str(data.get("department")).trim());
        if (data.containsKey("phone")) existing.setPhone(cleanPhone(data.get("phone")));
        if (data.containsKey("status")) existing.setStatus(str(data.get("status")).trim());

        if (data.containsKey("paymentRate")) {
            BigDecimal newRate = parseRate(data.get("paymentRate"));
            BigDecimal prevRate = existing.getPaymentRate() != null ? existing.getPaymentRate() : BigDecimal.ZERO;
            if (newRate.compareTo(prevRate) != 0) {
                existing.setPaymentRate(newRate);
                String updatedBy = str(data.get("updatedBy")).trim();
                String remarks = str(data.get("rateRemarks")).trim();
                recordRateHistory(
                        existing.getId(),
                        newRate,
                        updatedBy.isEmpty() ? "Admin/Supervisor" : updatedBy,
                        remarks.isEmpty() ? "Rate updated from " + prevRate.toPlainString() + " to " + newRate.toPlainString() : remarks
                );
            }
        }

        return workerRepository.save(existing);
    }

    @Transactional
    public Map<String, Object> deleteWorker(String id) {
        Worker existing = workerRepository.findById(id).orElse(null);
        if (existing == null) {
            return Map.of("id", id, "deleted", false);
        }

        long diamondCount = diamondRepository.countByAssignedWorkerId(id);
        long earningCount = earningRepository.countByWorkerId(id);
        long paymentCount = paymentRepository.countByWorkerId(id);

        if (diamondCount > 0 || earningCount > 0 || paymentCount > 0) {
            throw new IllegalStateException(
                    "Cannot delete worker \"" + existing.getName() + "\" because they have "
                            + diamondCount + " diamond assignment(s), "
                            + earningCount + " deposit earning record(s), and "
                            + paymentCount + " payment record(s). Mark the worker as INACTIVE instead."
            );
        }

        shapeRateRepository.deleteByWorkerId(id);
        rateHistoryRepository.deleteByWorkerId(id);
        workerRepository.deleteById(id);
        return Map.of("id", id, "deleted", true);
    }

    private void recordRateHistory(String workerId, BigDecimal rate, String updatedBy, String remarks) {
        WorkerRateHistory history = new WorkerRateHistory();
        history.setId("wrh-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4));
        history.setWorkerId(workerId);
        history.setRatePerCarat(rate);
        history.setUpdatedBy(updatedBy == null || updatedBy.isEmpty() ? "System" : updatedBy);
        history.setRemarks(remarks);
        rateHistoryRepository.save(history);
    }

    private BigDecimal parseRate(Object val) {
        if (val == null || String.valueOf(val).trim().isEmpty()) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        try {
            BigDecimal rate = new BigDecimal(String.valueOf(val).trim()).setScale(2, RoundingMode.HALF_UP);
            if (rate.compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("Payment rate per carat cannot be negative.");
            }
            return rate;
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("Invalid payment rate format.");
        }
    }

    private String cleanPhone(Object val) {
        String digits = str(val).replaceAll("\\D", "");
        return digits.length() > 10 ? digits.substring(0, 10) : digits;
    }

    private String str(Object obj) {
        return obj != null ? String.valueOf(obj) : "";
    }
}
