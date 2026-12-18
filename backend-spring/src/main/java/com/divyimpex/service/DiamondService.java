package com.divyimpex.service;

import com.divyimpex.entity.Company;
import com.divyimpex.entity.Diamond;
import com.divyimpex.entity.Dispatch;
import com.divyimpex.entity.History;
import com.divyimpex.entity.Worker;
import com.divyimpex.repository.CompanyRepository;
import com.divyimpex.repository.DiamondRepository;
import com.divyimpex.repository.DispatchRepository;
import com.divyimpex.repository.HistoryRepository;
import com.divyimpex.repository.WorkerRepository;
import com.divyimpex.security.UserPrincipal;
import com.divyimpex.util.DateTimeUtil;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DiamondService {

    private final DiamondRepository diamondRepository;
    private final CompanyRepository companyRepository;
    private final WorkerRepository workerRepository;
    private final HistoryRepository historyRepository;
    private final DispatchRepository dispatchRepository;
    private final DiamondStatusService diamondStatusService;
    private final WorkerPaymentService workerPaymentService;
    private final DateTimeUtil dateTimeUtil;
    private final ObjectMapper objectMapper;

    public DiamondService(DiamondRepository diamondRepository,
                          CompanyRepository companyRepository,
                          WorkerRepository workerRepository,
                          HistoryRepository historyRepository,
                          DispatchRepository dispatchRepository,
                          DiamondStatusService diamondStatusService,
                          WorkerPaymentService workerPaymentService,
                          DateTimeUtil dateTimeUtil,
                          ObjectMapper objectMapper) {
        this.diamondRepository = diamondRepository;
        this.companyRepository = companyRepository;
        this.workerRepository = workerRepository;
        this.historyRepository = historyRepository;
        this.dispatchRepository = dispatchRepository;
        this.diamondStatusService = diamondStatusService;
        this.workerPaymentService = workerPaymentService;
        this.dateTimeUtil = dateTimeUtil;
        this.objectMapper = objectMapper;
    }

    public List<Diamond> getAll() {
        List<Diamond> all = diamondRepository.findAll();
        boolean needsRecovery = all.stream().anyMatch(d ->
                "RETURNED".equalsIgnoreCase(str(d.getStatus()))
                && (d.getDispatchedDate() == null || d.getDispatchedDate().isBlank()));
        if (needsRecovery) {
            recoverReturnedDispatchDates(all);
        }
        return all;
    }

    public List<Diamond> getByStatusId(Integer statusId) {
        return diamondRepository.findByStatusId(statusId);
    }

    public List<Diamond> getByStatus(String status) {
        return diamondRepository.findByStatusIgnoreCase(status.trim());
    }

    public Page<Diamond> getPaged(int page, int size, String status, String companyId) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(200, Math.max(1, size));
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "receivedDate").and(Sort.by(Sort.Direction.DESC, "id")));
        if (status != null && !status.isBlank()) {
            return diamondRepository.findByStatusIgnoreCase(status.trim(), pageable);
        }
        if (companyId != null && !companyId.isBlank()) {
            return diamondRepository.findByCompanyId(companyId.trim(), pageable);
        }
        return diamondRepository.findAll(pageable);
    }

    public Diamond getByBarcode(String barcode) {
        if (barcode == null) return null;
        return diamondRepository.findFirstByBarcodeIgnoreCase(barcode.trim()).orElse(null);
    }

    @Transactional
    @SuppressWarnings("unchecked")
    public List<Diamond> receiveDiamondsBatch(Map<String, Object> data) {
        String companyId = str(data.get("companyId")).trim();
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new IllegalArgumentException("Invalid Company ID: " + companyId));

        List<Map<String, Object>> diamondsList = (List<Map<String, Object>>) data.get("diamondsList");
        if (diamondsList == null || diamondsList.isEmpty()) {
            throw new IllegalArgumentException("No diamonds provided in batch");
        }

        String receivedBy = nonEmptyOrDefault(str(data.get("receivedBy")).trim(), "Supervisor");
        String defaultRemarks = nonEmptyOrDefault(str(data.get("remarks")).trim(), "Received in batch");
        DateTimeUtil.FormattedTime timeInfo = dateTimeUtil.now();
        String receivedDate = nonEmptyOrDefault(str(data.get("receivedDate")).trim(), timeInfo.isoDate());
        String serialNo = str(data.get("serialNo")).trim();
        BigDecimal batchTotalWeight = toBigDecimal(data.get("batchTotalWeight") != null ? data.get("batchTotalWeight") : data.get("totalWeight"));

        Set<String> batchCombos = new HashSet<>();
        List<Diamond> created = new ArrayList<>();

        for (int i = 0; i < diamondsList.size(); i++) {
            Map<String, Object> item = diamondsList.get(i);
            String barcode = str(item.get("barcode")).trim().toUpperCase(Locale.ROOT);
            if (barcode.isEmpty()) {
                throw new IllegalArgumentException("Barcode is required for diamond at row " + (i + 1));
            }
            String roughCutVal = str(item.get("roughCutNo")).trim();
            String roughCutUpper = roughCutVal.toUpperCase(Locale.ROOT);
            String comboKey = barcode + "___" + roughCutUpper;

            if (batchCombos.contains(comboKey) ||
                diamondRepository.findByBarcodeIgnoreCaseAndRoughCutNoIgnoreCase(barcode, roughCutVal).isPresent()) {
                throw new IllegalStateException(
                        "Diamond with Barcode " + barcode +
                        (roughCutVal.isEmpty() ? "" : " and Rough/Cut #" + roughCutVal) +
                        " already exists!"
                );
            }
            batchCombos.add(comboKey);

            String shapeVal = str(item.get("shape")).trim();
            String sizeVal = !shapeVal.isEmpty() ? shapeVal : nonEmptyOrDefault(str(item.get("size")).trim(), "-");
            BigDecimal weight = nonNullBigDecimal(item.get("weight"));
            BigDecimal scaleWeight = item.get("scaleWeight") != null && !str(item.get("scaleWeight")).isBlank()
                    ? toBigDecimal(item.get("scaleWeight"))
                    : weight;
            BigDecimal targetWeight = toBigDecimal(item.get("targetWeight"));
            BigDecimal actualWeight = toBigDecimal(item.get("actualWeight"));
            String perotick = str(item.get("perotick")).trim().toUpperCase(Locale.ROOT);
            Object rawColor = item.get("color") != null ? item.get("color") : item.get("diamondColor");
            String color = str(rawColor).trim().toUpperCase(Locale.ROOT);
            String itemRemarks = str(item.get("remarks")).trim();

            Diamond d = new Diamond();
            d.setId("dia-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4));
            d.setSerialNo(serialNo);
            d.setBatchTotalWeight(batchTotalWeight);
            d.setBarcode(barcode);
            d.setRoughCutNo(roughCutVal);
            d.setCompanyId(company.getId());
            d.setCompanyCode(company.getCode());
            d.setCompanyName(company.getName());
            d.setShape(shapeVal);
            d.setSize(sizeVal);
            d.setWeight(weight);
            d.setScaleWeight(scaleWeight);
            d.setTargetWeight(targetWeight);
            d.setActualWeight(actualWeight);
            d.setPerotick(perotick);
            d.setColor(color);
            d.setReceivedDate(receivedDate);
            d.setReceivedBy(receivedBy);
            applyStatus(d, "RECEIVED");
            d.setRemarks(itemRemarks.isEmpty() ? defaultRemarks : itemRemarks);

            diamondRepository.save(d);
            created.add(d);

            StringBuilder weightDetail = new StringBuilder();
            if (!serialNo.isEmpty()) weightDetail.append("Sr: #").append(serialNo).append(", ");
            if (batchTotalWeight != null) weightDetail.append("Batch Wt: ").append(batchTotalWeight.stripTrailingZeros().toPlainString()).append(" ct, ");
            weightDetail.append("Kacha Wt: ").append(weight.stripTrailingZeros().toPlainString()).append(" ct");
            if (targetWeight != null) weightDetail.append(", Teyar Wt: ").append(targetWeight.stripTrailingZeros().toPlainString()).append(" ct");
            if (!perotick.isEmpty()) weightDetail.append(", Perotick: ").append(perotick);
            if (!color.isEmpty()) weightDetail.append(", Colour: ").append(color);
            if (!roughCutVal.isEmpty()) weightDetail.append(", Rough No: ").append(roughCutVal);
            if (!shapeVal.isEmpty()) weightDetail.append(", Shape: ").append(shapeVal);

            saveHistory(
                    d.getId(),
                    d.getBarcode(),
                    "Diamond Received",
                    receivedBy,
                    timeInfo,
                    "Received from " + company.getName() + ". " + weightDetail +
                    (itemRemarks.isEmpty() ? "" : " [" + itemRemarks + "]")
            );
        }

        return created;
    }

    @Transactional
    public Diamond updateDiamond(Map<String, Object> data) {
        if (data == null || data.isEmpty()) {
            throw new IllegalArgumentException("No diamond data provided");
        }
        String id = str(data.get("id")).trim();
        String barcode = str(data.get("barcode")).trim().toUpperCase(Locale.ROOT);
        if (id.isEmpty() && barcode.isEmpty()) {
            throw new IllegalArgumentException("Diamond ID or Barcode is required");
        }

        String originalBarcode = data.get("originalBarcode") != null
                ? str(data.get("originalBarcode")).trim().toUpperCase(Locale.ROOT)
                : barcode;
        String newBarcode = !barcode.isEmpty() ? barcode : originalBarcode;

        Diamond target = findDiamond(id, originalBarcode)
                .orElseThrow(() -> new IllegalArgumentException("Diamond record not found"));

        String previousBarcode = target.getBarcode();

        if (!newBarcode.isEmpty() && !newBarcode.equalsIgnoreCase(previousBarcode)) {
            target.setBarcode(newBarcode);
        }
        if (data.containsKey("roughCutNo")) target.setRoughCutNo(str(data.get("roughCutNo")).trim());
        if (data.containsKey("serialNo")) target.setSerialNo(str(data.get("serialNo")).trim());
        if (data.containsKey("shape")) {
            String shape = str(data.get("shape")).trim();
            target.setShape(shape);
            target.setSize(shape);
        }
        if (data.containsKey("weight")) target.setWeight(nonNullBigDecimal(data.get("weight")));
        if (data.containsKey("targetWeight")) target.setTargetWeight(toBigDecimal(data.get("targetWeight")));
        if (data.containsKey("actualWeight")) target.setActualWeight(toBigDecimal(data.get("actualWeight")));
        if (data.containsKey("perotick")) target.setPerotick(str(data.get("perotick")).trim().toUpperCase(Locale.ROOT));
        if (data.containsKey("color")) {
            target.setColor(str(data.get("color")).trim().toUpperCase(Locale.ROOT));
        } else if (data.containsKey("diamondColor")) {
            target.setColor(str(data.get("diamondColor")).trim().toUpperCase(Locale.ROOT));
        }
        if (data.containsKey("companyId")) {
            String newCompanyId = str(data.get("companyId")).trim();
            if (!newCompanyId.isEmpty() && !newCompanyId.equals(target.getCompanyId())) {
                companyRepository.findById(newCompanyId).ifPresent(comp -> {
                    target.setCompanyId(comp.getId());
                    target.setCompanyCode(comp.getCode());
                    target.setCompanyName(comp.getName());
                });
            }
        }
        if (data.containsKey("remarks")) target.setRemarks(str(data.get("remarks")));
        if (data.containsKey("statusId") && data.get("statusId") != null && !str(data.get("statusId")).isBlank()) {
            try {
                Integer stId = Integer.parseInt(str(data.get("statusId")).trim());
                String resolvedCode = diamondStatusService.resolveStatusCode(stId);
                target.setStatusId(stId);
                if (resolvedCode != null) target.setStatus(resolvedCode);
            } catch (NumberFormatException ignored) {}
        } else if (data.containsKey("status")) {
            applyStatus(target, str(data.get("status")).trim());
        }

        diamondRepository.save(target);
        workerPaymentService.syncDiamondDeposit(target);

        if (!newBarcode.isEmpty() && !originalBarcode.isEmpty() && !newBarcode.equalsIgnoreCase(originalBarcode)) {
            historyRepository.updateBarcodeForDiamond(target.getId(), originalBarcode, newBarcode);
        }

        DateTimeUtil.FormattedTime timeInfo = dateTimeUtil.now();
        String barcodeNote = (!newBarcode.isEmpty() && !originalBarcode.isEmpty() && !newBarcode.equalsIgnoreCase(originalBarcode))
                ? "Barcode corrected: " + originalBarcode + " -> " + newBarcode + ". "
                : "";
        String updatedBy = nonEmptyOrDefault(str(data.get("updatedBy")).trim(), "Admin Manager");
        String editReason = nonEmptyOrDefault(str(data.get("editReason")).trim(), "Correction of entry typo");

        saveHistory(
                target.getId(),
                target.getBarcode(),
                "Record Details Updated",
                updatedBy,
                timeInfo,
                barcodeNote + "Diamond specs updated: " + editReason
        );

        return target;
    }

    @Transactional
    @SuppressWarnings("unchecked")
    public Map<String, Object> assignDiamondsBatch(Map<String, Object> data) {
        List<String> diamondIds = new ArrayList<>();
        if (data.get("diamondIds") instanceof List<?> list) {
            for (Object o : list) {
                if (o != null && !String.valueOf(o).isBlank()) diamondIds.add(String.valueOf(o).trim());
            }
        }
        String singleId = str(data.get("diamondId")).trim();
        if (!singleId.isEmpty() && !diamondIds.contains(singleId)) {
            diamondIds.add(singleId);
        }

        List<String> barcodes = new ArrayList<>();
        if (data.get("barcodes") instanceof List<?> list) {
            for (Object o : list) {
                if (o != null && !String.valueOf(o).isBlank()) {
                    barcodes.add(String.valueOf(o).trim().toUpperCase(Locale.ROOT));
                }
            }
        }
        String singleBarcode = str(data.get("barcode")).trim().toUpperCase(Locale.ROOT);
        if (!singleBarcode.isEmpty() && !barcodes.contains(singleBarcode)) {
            barcodes.add(singleBarcode);
        }

        String workerId = str(data.get("workerId")).trim();
        Worker worker = workerRepository.findById(workerId)
                .orElseThrow(() -> new IllegalArgumentException("Worker not found"));

        if (diamondIds.isEmpty() && barcodes.isEmpty()) {
            throw new IllegalArgumentException("No barcodes or diamond IDs provided for assignment");
        }

        String assignedBy = nonEmptyOrDefault(str(data.get("assignedBy")).trim(), "Supervisor");
        DateTimeUtil.FormattedTime timeInfo = dateTimeUtil.now();
        List<Diamond> assignedList = new ArrayList<>();

        if (!diamondIds.isEmpty()) {
            for (String dId : diamondIds) {
                Diamond d = diamondRepository.findById(dId)
                        .orElseThrow(() -> new IllegalArgumentException("Record with id=" + dId + " not found"));
                applyAssignment(d, worker, assignedBy, timeInfo);
                assignedList.add(d);
            }
        } else {
            for (String bc : barcodes) {
                Diamond d = diamondRepository.findFirstByBarcodeIgnoreCase(bc)
                        .orElseThrow(() -> new IllegalArgumentException("Record with barcode=" + bc + " not found"));
                applyAssignment(d, worker, assignedBy, timeInfo);
                assignedList.add(d);
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", true);
        result.put("count", assignedList.size());
        result.put("assignedCount", assignedList.size());
        result.put("workerName", worker.getName());
        result.put("assignedWorkerId", worker.getId());
        result.put("assignedWorkerName", worker.getName());
        result.put("assignedDate", timeInfo.isoDate());
        result.put("status", "ASSIGNED");
        result.put("diamonds", assignedList);
        return result;
    }

    private void applyAssignment(Diamond d, Worker worker, String assignedBy, DateTimeUtil.FormattedTime timeInfo) {
        String currentStatus = d.getStatus() != null ? d.getStatus().trim().toUpperCase(Locale.ROOT) : "RECEIVED";
        if (!"RECEIVED".equals(currentStatus) && !"REWORK".equals(currentStatus)) {
            throw new IllegalStateException("Diamond " + d.getBarcode() + " is already " + currentStatus + " and cannot be assigned again.");
        }
        d.setAssignedWorkerId(worker.getId());
        d.setAssignedWorkerName(worker.getName());
        d.setAssignedDate(timeInfo.isoDate());
        applyStatus(d, "ASSIGNED");
        diamondRepository.save(d);

        saveHistory(
                d.getId(),
                d.getBarcode(),
                "Assigned to " + worker.getName(),
                assignedBy,
                timeInfo,
                "Assigned for " + worker.getDepartment() + " work"
        );
    }

    @Transactional
    public Diamond startWork(Map<String, Object> data, UserPrincipal principal) {
        String id = str(data.get("diamondId")).trim();
        String barcode = str(data.get("barcode")).trim().toUpperCase(Locale.ROOT);
        Diamond target = assertWorkerDiamondAccess(id, barcode, principal);

        applyStatus(target, "IN PROGRESS");
        diamondRepository.save(target);
        workerPaymentService.syncDiamondDeposit(target);

        DateTimeUtil.FormattedTime timeInfo = dateTimeUtil.now();
        String actor = principal != null && !str(principal.getName()).isEmpty()
                ? principal.getName()
                : nonEmptyOrDefault(str(data.get("workerName")).trim(), "Worker");

        saveHistory(target.getId(), target.getBarcode(), "Work Started", actor, timeInfo, "Production work in progress");
        return target;
    }

    @Transactional
    public Diamond markWorkCompleted(Map<String, Object> data, UserPrincipal principal) {
        String id = str(data.get("diamondId")).trim();
        String barcode = str(data.get("barcode")).trim().toUpperCase(Locale.ROOT);
        Diamond target = assertWorkerDiamondAccess(id, barcode, principal);

        DateTimeUtil.FormattedTime timeInfo = dateTimeUtil.now();
        String actor = principal != null && !str(principal.getName()).isEmpty()
                ? principal.getName()
                : nonEmptyOrDefault(str(data.get("workerName")).trim(), "Worker");

        applyStatus(target, "WORK COMPLETED");
        target.setCompletedDate(timeInfo.isoDate());
        target.setCompletedBy(actor);
        diamondRepository.save(target);
        workerPaymentService.syncDiamondDeposit(target);

        saveHistory(target.getId(), target.getBarcode(), "Work Completed", actor, timeInfo, "Worker marked diamond production completed");
        return target;
    }

    @Transactional
    public Diamond depositDiamond(Map<String, Object> data, UserPrincipal principal) {
        String id = str(data.get("diamondId")).trim();
        String barcode = str(data.get("barcode")).trim().toUpperCase(Locale.ROOT);
        Diamond target = assertWorkerDiamondAccess(id, barcode, principal);

        DateTimeUtil.FormattedTime timeInfo = dateTimeUtil.now();
        String actor = principal != null && !str(principal.getName()).isEmpty()
                ? principal.getName()
                : nonEmptyOrDefault(str(data.get("workerName")).trim(), "Worker");

        applyStatus(target, "DEPOSITED");
        target.setDepositedDate(timeInfo.isoDate());
        diamondRepository.save(target);
        workerPaymentService.syncDiamondDeposit(target);

        saveHistory(target.getId(), target.getBarcode(), "Diamond Deposited", actor, timeInfo, "Returned to safe for barcode & weight verification");
        return target;
    }

    @Transactional
    public Diamond verifyDiamond(Map<String, Object> data) {
        String id = str(data.get("diamondId")).trim();
        String barcode = str(data.get("barcode")).trim().toUpperCase(Locale.ROOT);
        Diamond target = findDiamond(id, barcode)
                .orElseThrow(() -> new IllegalArgumentException("Diamond not found"));

        BigDecimal actualWeight = toBigDecimal(data.get("actualWeight"));
        if (actualWeight == null) {
            throw new IllegalArgumentException("Actual weight is required");
        }
        boolean isApproved = data.get("isApproved") instanceof Boolean b
                ? b
                : Boolean.parseBoolean(str(data.get("isApproved")));
        String verifiedBy = nonEmptyOrDefault(str(data.get("verifiedBy")).trim(), "QC Supervisor");
        String remarks = str(data.get("remarks")).trim();

        DateTimeUtil.FormattedTime timeInfo = dateTimeUtil.now();
        String newStatus = isApproved ? "COMPLETED" : "REWORK";

        if (data.get("targetWeight") != null && !str(data.get("targetWeight")).isBlank()) {
            BigDecimal parsedTarget = toBigDecimal(data.get("targetWeight"));
            if (parsedTarget != null && parsedTarget.compareTo(BigDecimal.ZERO) > 0) {
                target.setTargetWeight(parsedTarget);
            }
        }
        target.setActualWeight(actualWeight);
        target.setVerifiedDate(timeInfo.isoDate());
        target.setVerifiedBy(verifiedBy);
        applyStatus(target, newStatus);
        if (!remarks.isEmpty()) {
            target.setRemarks(remarks);
        }
        diamondRepository.save(target);
        workerPaymentService.syncDiamondDeposit(target);

        BigDecimal origWeight = target.getWeight() != null ? target.getWeight() : BigDecimal.ZERO;
        BigDecimal diff = origWeight.subtract(actualWeight).setScale(3, RoundingMode.HALF_UP);
        saveHistory(
                target.getId(),
                target.getBarcode(),
                isApproved ? "Barcode & Weight Verified" : "QC Verification Failed (Rework)",
                verifiedBy,
                timeInfo,
                "Actual Weight: " + actualWeight.stripTrailingZeros().toPlainString() + " ct. Diff: " + diff.toPlainString() + " ct. " + remarks
        );

        saveHistory(
                target.getId(),
                target.getBarcode(),
                "Status changed to " + newStatus,
                verifiedBy,
                timeInfo,
                isApproved ? "Approved & marked COMPLETED" : "Flagged for REWORK"
        );

        return target;
    }

    @Transactional
    public Diamond returnUnworkableDiamond(Map<String, Object> data) {
        String id = str(data.get("diamondId")).trim();
        String barcode = str(data.get("barcode")).trim().toUpperCase(Locale.ROOT);
        Diamond target = findDiamond(id, barcode)
                .orElseThrow(() -> new IllegalArgumentException("Diamond not found"));

        String returnedBy = nonEmptyOrDefault(str(data.get("returnedBy")).trim(), "QC Supervisor");
        String remarks = nonEmptyOrDefault(str(data.get("remarks")).trim(), "Returned unworked (Worker unable to work)");
        DateTimeUtil.FormattedTime timeInfo = dateTimeUtil.now();

        target.setActualWeight(null);
        target.setVerifiedDate(timeInfo.isoDate());
        target.setVerifiedBy(returnedBy);
        applyStatus(target, "WORKER RETURN");
        target.setRemarks(remarks);
        diamondRepository.save(target);
        workerPaymentService.syncDiamondDeposit(target);

        saveHistory(
                target.getId(),
                target.getBarcode(),
                "Returned (Unable to Work)",
                returnedBy,
                timeInfo,
                remarks
        );

        return target;
    }

    private Diamond assertWorkerDiamondAccess(String diamondId, String barcode, UserPrincipal principal) {
        Diamond target = findDiamond(diamondId, barcode)
                .orElseThrow(() -> new IllegalArgumentException("Diamond not found."));

        if (principal != null && "worker".equalsIgnoreCase(principal.getRole())) {
            String assignedId = str(target.getAssignedWorkerId()).trim();
            String userWorkerId = str(principal.getWorkerId()).trim();
            String assignedName = str(target.getAssignedWorkerName()).trim().toLowerCase(Locale.ROOT);
            String workerName = str(principal.getName()).trim().toLowerCase(Locale.ROOT);

            boolean matchesId = !userWorkerId.isEmpty() && userWorkerId.equals(assignedId);
            boolean matchesName = !workerName.isEmpty() && workerName.equals(assignedName);
            if (!matchesId && !matchesName) {
                throw new SecurityException("Forbidden: You can only update diamonds assigned to your workbench.");
            }
        }
        return target;
    }

    private void recoverReturnedDispatchDates(List<Diamond> diamonds) {
        Map<String, String[]> fromDispatchById = new java.util.HashMap<>();
        Map<String, String[]> fromDispatchByBarcode = new java.util.HashMap<>();
        for (Dispatch dp : dispatchRepository.findAll()) {
            String dDate = str(dp.getDispatchDate()).trim();
            String challan = str(dp.getChallanNo()).trim();
            if (dDate.isEmpty() || dp.getDiamondsSnapshot() == null || dp.getDiamondsSnapshot().isBlank()) continue;
            try {
                List<Map<String, Object>> snaps = objectMapper.readValue(dp.getDiamondsSnapshot(), new TypeReference<>() {});
                for (Map<String, Object> s : snaps) {
                    String id = str(s.get("id")).trim();
                    String bc = str(s.get("barcode")).trim().toUpperCase(Locale.ROOT);
                    if (!id.isEmpty()) fromDispatchById.put(id, new String[]{dDate, challan});
                    if (!bc.isEmpty()) fromDispatchByBarcode.put(bc, new String[]{dDate, challan});
                }
            } catch (Exception ignored) {}
        }

        Map<String, String> fromHistById = new java.util.HashMap<>();
        Map<String, String> fromHistByBarcode = new java.util.HashMap<>();
        DateTimeFormatter histFmt = DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH);
        for (History h : historyRepository.findAll()) {
            if (!"Submitted to Company".equalsIgnoreCase(str(h.getAction()).trim())) continue;
            String rawDate = str(h.getDate()).trim();
            String iso = rawDate;
            try {
                if (!rawDate.matches("\\d{4}-\\d{2}-\\d{2}")) {
                    iso = LocalDate.parse(rawDate, histFmt).toString();
                }
            } catch (Exception ignored) {}
            if (!iso.matches("\\d{4}-\\d{2}-\\d{2}")) continue;
            String dId = str(h.getDiamondId()).trim();
            String bc = str(h.getBarcode()).trim().toUpperCase(Locale.ROOT);
            if (!dId.isEmpty()) fromHistById.put(dId, iso);
            if (!bc.isEmpty()) fromHistByBarcode.put(bc, iso);
        }

        for (Diamond d : diamonds) {
            if (!"RETURNED".equalsIgnoreCase(str(d.getStatus()))) continue;
            if (d.getDispatchedDate() != null && !d.getDispatchedDate().isBlank()) continue;
            String bc = str(d.getBarcode()).trim().toUpperCase(Locale.ROOT);
            String[] dpMatch = fromDispatchById.getOrDefault(d.getId(), fromDispatchByBarcode.get(bc));
            if (dpMatch != null) {
                d.setDispatchedDate(dpMatch[0]);
                if ((d.getChallanNo() == null || d.getChallanNo().isBlank()) && !dpMatch[1].isEmpty()) {
                    d.setChallanNo(dpMatch[1]);
                }
            } else {
                String histDate = fromHistById.getOrDefault(d.getId(), fromHistByBarcode.get(bc));
                if (histDate != null) {
                    d.setDispatchedDate(histDate);
                }
            }
        }
    }

    private void applyStatus(Diamond d, String statusCode) {
        d.setStatus(statusCode);
        d.setStatusId(diamondStatusService.resolveStatusId(statusCode));
    }

    private Optional<Diamond> findDiamond(String id, String barcode) {
        if (id != null && !id.isEmpty()) {
            Optional<Diamond> byId = diamondRepository.findById(id);
            if (byId.isPresent()) return byId;
        }
        if (barcode != null && !barcode.isEmpty()) {
            return diamondRepository.findFirstByBarcodeIgnoreCase(barcode);
        }
        return Optional.empty();
    }

    private void saveHistory(String diamondId, String barcode, String action, String performedBy,
                             DateTimeUtil.FormattedTime timeInfo, String remarks) {
        History h = new History();
        h.setId("hist-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4));
        h.setDiamondId(diamondId);
        h.setBarcode(barcode);
        h.setAction(action);
        h.setPerformedBy(performedBy);
        h.setDate(timeInfo.dateStr());
        h.setTime(timeInfo.timeStr());
        h.setRemarks(remarks);
        historyRepository.save(h);
    }

    private BigDecimal toBigDecimal(Object val) {
        if (val == null) return null;
        String s = String.valueOf(val).trim();
        if (s.isEmpty()) return null;
        try {
            return new BigDecimal(s);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private BigDecimal nonNullBigDecimal(Object val) {
        BigDecimal bd = toBigDecimal(val);
        return bd != null ? bd : BigDecimal.ZERO;
    }

    private String str(Object obj) {
        return obj != null ? String.valueOf(obj) : "";
    }

    private String nonEmptyOrDefault(String val, String fallback) {
        return (val == null || val.isEmpty()) ? fallback : val;
    }
}
