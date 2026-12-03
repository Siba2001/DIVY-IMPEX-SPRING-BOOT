package com.divyimpex.service;

import com.divyimpex.entity.History;
import com.divyimpex.repository.HistoryRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class HistoryService {

    private final HistoryRepository historyRepository;

    public HistoryService(HistoryRepository historyRepository) {
        this.historyRepository = historyRepository;
    }

    public List<History> getAll() {
        return historyRepository.findAll();
    }

    public List<History> getDiamondHistory(String query) {
        if (query == null || query.isBlank()) {
            return List.of();
        }
        String clean = query.trim();
        return historyRepository.findByBarcodeIgnoreCaseOrDiamondIdIgnoreCase(clean, clean);
    }
}
