package com.divyimpex.repository;

import com.divyimpex.entity.WorkerPayment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkerPaymentRepository extends JpaRepository<WorkerPayment, String> {
    List<WorkerPayment> findAllByOrderByCreatedAtDesc();
    List<WorkerPayment> findByWorkerIdOrderByPaymentCycleDesc(String workerId);
    long countByWorkerId(String workerId);

    @Query("SELECT COALESCE(MAX(p.paymentCycle), 0) FROM WorkerPayment p WHERE p.workerId = :workerId")
    Integer findMaxCycleByWorkerId(@Param("workerId") String workerId);
}
