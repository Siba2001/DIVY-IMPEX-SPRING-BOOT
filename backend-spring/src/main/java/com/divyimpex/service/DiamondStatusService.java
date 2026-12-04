package com.divyimpex.service;

import com.divyimpex.entity.DiamondStatus;
import com.divyimpex.repository.DiamondStatusRepository;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;

@Service
public class DiamondStatusService {

    private final DiamondStatusRepository statusRepository;

    public DiamondStatusService(DiamondStatusRepository statusRepository) {
        this.statusRepository = statusRepository;
    }

    public List<DiamondStatus> getAll() {
        return statusRepository.findAllByOrderBySortOrderAsc();
    }

    public Integer resolveStatusId(String statusCode) {
        if (statusCode == null || statusCode.isBlank()) {
            return null;
        }
        String normalized = statusCode.trim().toUpperCase(Locale.ROOT);
        return statusRepository.findByCodeIgnoreCase(normalized)
                .map(DiamondStatus::getId)
                .orElse(null);
    }

    public String resolveStatusCode(Integer statusId) {
        if (statusId == null) {
            return null;
        }
        return statusRepository.findById(statusId)
                .map(DiamondStatus::getCode)
                .orElse(null);
    }
}
