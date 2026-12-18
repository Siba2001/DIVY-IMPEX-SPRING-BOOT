package com.divyimpex.service;

import com.divyimpex.entity.History;
import com.divyimpex.repository.HistoryRepository;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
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

    public Page<History> getPaged(int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(200, Math.max(1, size));
        return historyRepository.findAll(PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "date").and(Sort.by(Sort.Direction.DESC, "id"))));
    }

    public List<History> getDiamondHistory(String query) {
        if (query == null || query.isBlank()) {
            return List.of();
        }
        String clean = query.trim();
        return historyRepository.findByBarcodeIgnoreCaseOrDiamondIdIgnoreCase(clean, clean);
    }
}
