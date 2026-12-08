package com.divyimpex.repository;

import com.divyimpex.entity.WorkerShapeRate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkerShapeRateRepository extends JpaRepository<WorkerShapeRate, String> {
    List<WorkerShapeRate> findByWorkerIdOrderByShapeAsc(String workerId);
    Optional<WorkerShapeRate> findByWorkerIdAndShapeIgnoreCase(String workerId, String shape);
    void deleteByWorkerId(String workerId);
}
