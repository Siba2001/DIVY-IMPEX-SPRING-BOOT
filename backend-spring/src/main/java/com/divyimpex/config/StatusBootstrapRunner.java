package com.divyimpex.config;

import com.divyimpex.entity.Diamond;
import com.divyimpex.entity.DiamondStatus;
import com.divyimpex.repository.DiamondRepository;
import com.divyimpex.repository.DiamondStatusRepository;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(1)
public class StatusBootstrapRunner implements ApplicationRunner {

    private static final List<DiamondStatus> DEFAULT_STATUSES = List.of(
            new DiamondStatus(1, "RECEIVED", "Received", "PENDING", 1),
            new DiamondStatus(2, "ASSIGNED", "Assigned", "PENDING", 2),
            new DiamondStatus(3, "IN PROGRESS", "In Progress", "PRODUCTION", 3),
            new DiamondStatus(4, "WORK COMPLETED", "Work Completed", "PRODUCTION", 4),
            new DiamondStatus(5, "DEPOSITED", "Deposited", "QC", 5),
            new DiamondStatus(6, "VERIFIED", "Verified", "COMPLETED", 6),
            new DiamondStatus(7, "COMPLETED", "Completed", "COMPLETED", 7),
            new DiamondStatus(8, "REWORK", "Rework", "PENDING", 8),
            new DiamondStatus(9, "RETURNED", "Returned (Submitted)", "RETURNED", 9),
            new DiamondStatus(10, "WORKER RETURN", "Worker Return (Unworked)", "RETURNED", 10)
    );

    private final DiamondStatusRepository statusRepository;
    private final DiamondRepository diamondRepository;

    public StatusBootstrapRunner(DiamondStatusRepository statusRepository,
                                 DiamondRepository diamondRepository) {
        this.statusRepository = statusRepository;
        this.diamondRepository = diamondRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (DiamondStatus st : DEFAULT_STATUSES) {
            if (!statusRepository.existsById(st.getId())) {
                statusRepository.save(st);
            }
        }

        Map<String, Integer> codeToId = statusRepository.findAll().stream()
                .collect(Collectors.toMap(
                        s -> s.getCode().trim().toUpperCase(Locale.ROOT),
                        DiamondStatus::getId,
                        (a, b) -> a
                ));

        List<Diamond> diamonds = diamondRepository.findAll();
        for (Diamond d : diamonds) {
            if (d.getStatusId() == null && d.getStatus() != null) {
                Integer resolvedId = codeToId.get(d.getStatus().trim().toUpperCase(Locale.ROOT));
                if (resolvedId != null) {
                    d.setStatusId(resolvedId);
                    diamondRepository.save(d);
                }
            }
        }
    }
}
