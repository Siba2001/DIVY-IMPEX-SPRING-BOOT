package com.divyimpex.service;

import com.divyimpex.entity.Company;
import com.divyimpex.entity.Diamond;
import com.divyimpex.entity.Dispatch;
import com.divyimpex.entity.History;
import com.divyimpex.repository.CompanyRepository;
import com.divyimpex.repository.DiamondRepository;
import com.divyimpex.repository.DispatchRepository;
import com.divyimpex.repository.HistoryRepository;
import com.divyimpex.util.DateTimeUtil;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DispatchService {

    private final DispatchRepository dispatchRepository;
    private final DiamondRepository diamondRepository;
    private final CompanyRepository companyRepository;
    private final HistoryRepository historyRepository;
    private final DiamondStatusService diamondStatusService;
    private final WorkerPaymentService workerPaymentService;
    private final DateTimeUtil dateTimeUtil;
    private final ObjectMapper objectMapper;

    public DispatchService(DispatchRepository dispatchRepository,
                           DiamondRepository diamondRepository,
                           CompanyRepository companyRepository,
                           HistoryRepository historyRepository,
                           DiamondStatusService diamondStatusService,
                           WorkerPaymentService workerPaymentService,
                           DateTimeUtil dateTimeUtil,
                           ObjectMapper objectMapper) {
        this.dispatchRepository = dispatchRepository;
        this.diamondRepository = diamondRepository;
        this.companyRepository = companyRepository;
        this.historyRepository = historyRepository;
        this.diamondStatusService = diamondStatusService;
        this.workerPaymentService = workerPaymentService;
        this.dateTimeUtil = dateTimeUtil;
        this.objectMapper = objectMapper;
    }

    public List<Map<String, Object>> getAll() {
        return dispatchRepository.findAll().stream().map(this::toDispatchDto).toList();
    }

    @Transactional
    public Map<String, Object> submitDiamondsToCompany(Map<String, Object> data) {
        String companyId = str(data.get("companyId")).trim();
        Company company = !companyId.isEmpty() ? companyRepository.findById(companyId).orElse(null) : null;

        Set<String> idSet = new HashSet<>();
        if (data.get("diamondIds") instanceof List<?> ids) {
            for (Object id : ids) {
                if (id != null && !String.valueOf(id).isBlank()) idSet.add(String.valueOf(id).trim());
            }
        }
        Set<String> barcodeSet = new HashSet<>();
        if (data.get("barcodes") instanceof List<?> bcs) {
            for (Object bc : bcs) {
                if (bc != null && !String.valueOf(bc).isBlank()) barcodeSet.add(String.valueOf(bc).trim().toUpperCase(Locale.ROOT));
            }
        }

        List<Diamond> targetDiamonds = new ArrayList<>();
        for (Diamond d : diamondRepository.findAll()) {
            boolean match = !idSet.isEmpty()
                    ? idSet.contains(d.getId())
                    : barcodeSet.contains(str(d.getBarcode()).trim().toUpperCase(Locale.ROOT));
            if (match) {
                targetDiamonds.add(d);
            }
        }

        if (targetDiamonds.isEmpty()) {
            throw new IllegalArgumentException("No valid diamonds selected for company submission");
        }

        DateTimeUtil.FormattedTime timeInfo = dateTimeUtil.now();
        String effectiveDispatchDate = nonEmptyOrDefault(str(data.get("dispatchDate")).trim(), timeInfo.isoDate());
        String compCode = company != null ? company.getCode() : nonEmptyOrDefault(targetDiamonds.get(0).getCompanyCode(), "DIVY");
        String tsSuffix = String.valueOf(System.currentTimeMillis());
        tsSuffix = tsSuffix.substring(Math.max(0, tsSuffix.length() - 6));
        String effectiveChallanNo = nonEmptyOrDefault(str(data.get("challanNo")).trim(), "DC-" + compCode + "-" + tsSuffix);
        String effectiveDispatchedBy = nonEmptyOrDefault(str(data.get("dispatchedBy")).trim(), "Dispatch Supervisor");
        String defaultContact = company != null ? str(company.getContactPerson()).trim() : "";
        String effectiveReceiver = nonEmptyOrDefault(str(data.get("receiverName")).trim(), nonEmptyOrDefault(defaultContact, "Authorized Representative"));
        String compName = company != null ? company.getName() : nonEmptyOrDefault(targetDiamonds.get(0).getCompanyName(), "Client Company");
        String remarks = str(data.get("remarks")).trim();

        BigDecimal totalOrigWeight = BigDecimal.ZERO;
        BigDecimal totalActWeight = BigDecimal.ZERO;
        List<Map<String, Object>> snapshots = new ArrayList<>();
        List<String> outBarcodes = new ArrayList<>();
        List<String> outIds = new ArrayList<>();

        for (Diamond d : targetDiamonds) {
            d.setStatus("RETURNED");
            d.setStatusId(diamondStatusService.resolveStatusId("RETURNED"));
            d.setDispatchedDate(effectiveDispatchDate);
            d.setChallanNo(effectiveChallanNo);
            d.setReceiverName(effectiveReceiver);
            d.setDispatchRemarks(remarks);
            d.setRemarks("Returned to " + compName + " under Challan #" + effectiveChallanNo);
            diamondRepository.save(d);
            workerPaymentService.syncDiamondDeposit(d);

            BigDecimal origW = d.getWeight() != null ? d.getWeight() : BigDecimal.ZERO;
            BigDecimal actW = d.getActualWeight() != null ? d.getActualWeight() : origW;
            totalOrigWeight = totalOrigWeight.add(origW);
            totalActWeight = totalActWeight.add(actW);

            Map<String, Object> snap = new LinkedHashMap<>();
            snap.put("id", d.getId());
            snap.put("barcode", d.getBarcode());
            snap.put("serialNo", str(d.getSerialNo()));
            snap.put("roughCutNo", str(d.getRoughCutNo()));
            snap.put("shape", nonEmptyOrDefault(str(d.getShape()), nonEmptyOrDefault(str(d.getSize()), "-")));
            snap.put("size", d.getSize());
            snap.put("weight", origW);
            snap.put("actualWeight", actW);
            snap.put("workerName", nonEmptyOrDefault(str(d.getAssignedWorkerName()), "-"));
            snapshots.add(snap);

            outBarcodes.add(d.getBarcode());
            outIds.add(d.getId());

            History h = new History();
            h.setId("hist-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4));
            h.setDiamondId(d.getId());
            h.setBarcode(d.getBarcode());
            h.setAction("Submitted to Company");
            h.setPerformedBy(effectiveDispatchedBy);
            h.setDate(timeInfo.dateStr());
            h.setTime(timeInfo.timeStr());
            h.setRemarks("Returned to " + compName + " under Challan #" + effectiveChallanNo + ". Receiver: " + effectiveReceiver);
            historyRepository.save(h);
        }

        Dispatch dispatch = new Dispatch();
        dispatch.setId("disp-" + System.currentTimeMillis());
        dispatch.setChallanNo(effectiveChallanNo);
        dispatch.setCompanyId(company != null ? company.getId() : targetDiamonds.get(0).getCompanyId());
        dispatch.setCompanyCode(compCode);
        dispatch.setCompanyName(compName);
        dispatch.setDispatchDate(effectiveDispatchDate);
        dispatch.setDispatchTime(timeInfo.timeStr());
        dispatch.setDiamondsCount(targetDiamonds.size());
        dispatch.setTotalOriginalWeight(totalOrigWeight.setScale(3, RoundingMode.HALF_UP));
        dispatch.setTotalActualWeight(totalActWeight.setScale(3, RoundingMode.HALF_UP));
        dispatch.setReceiverName(effectiveReceiver);
        dispatch.setDispatchedBy(effectiveDispatchedBy);
        dispatch.setRemarks(remarks);

        try {
            dispatch.setDiamondsSnapshot(objectMapper.writeValueAsString(snapshots));
        } catch (Exception e) {
            dispatch.setDiamondsSnapshot("[]");
        }

        dispatchRepository.save(dispatch);

        Map<String, Object> dto = toDispatchDto(dispatch);
        dto.put("barcodes", outBarcodes);
        dto.put("diamondIds", outIds);
        return dto;
    }

    private Map<String, Object> toDispatchDto(Dispatch dp) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", dp.getId());
        dto.put("challanNo", dp.getChallanNo());
        dto.put("companyId", dp.getCompanyId());
        dto.put("companyCode", dp.getCompanyCode());
        dto.put("companyName", dp.getCompanyName());
        dto.put("dispatchDate", dp.getDispatchDate());
        dto.put("dispatchTime", dp.getDispatchTime());
        dto.put("diamondsCount", dp.getDiamondsCount());
        dto.put("totalOriginalWeight", dp.getTotalOriginalWeight());
        dto.put("totalActualWeight", dp.getTotalActualWeight());
        dto.put("receiverName", dp.getReceiverName());
        dto.put("dispatchedBy", dp.getDispatchedBy());
        dto.put("remarks", dp.getRemarks());

        List<Map<String, Object>> snapshots = List.of();
        if (dp.getDiamondsSnapshot() != null && !dp.getDiamondsSnapshot().isBlank()) {
            try {
                snapshots = objectMapper.readValue(dp.getDiamondsSnapshot(), new TypeReference<>() {});
            } catch (Exception ignored) {}
        }
        dto.put("diamonds", snapshots);
        dto.put("barcodes", snapshots.stream().map(s -> str(s.get("barcode"))).toList());
        dto.put("diamondIds", snapshots.stream().map(s -> str(s.get("id"))).toList());
        return dto;
    }

    private String str(Object obj) {
        return obj != null ? String.valueOf(obj) : "";
    }

    private String nonEmptyOrDefault(String val, String fallback) {
        return (val == null || val.isEmpty()) ? fallback : val;
    }
}
