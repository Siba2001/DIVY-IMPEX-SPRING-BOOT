package com.divyimpex.repository;

import com.divyimpex.entity.WorkerRateHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkerRateHistoryRepository extends JpaRepository<WorkerRateHistory, String> {
    List<WorkerRateHistory> findByWorkerIdOrderByEffectiveFromDesc(String workerId);
    void deleteByWorkerId(String workerId);
}
