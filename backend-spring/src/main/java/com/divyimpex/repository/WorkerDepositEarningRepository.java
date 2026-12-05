package com.divyimpex.repository;

import com.divyimpex.entity.WorkerDepositEarning;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkerDepositEarningRepository extends JpaRepository<WorkerDepositEarning, String> {
    Optional<WorkerDepositEarning> findByDiamondId(String diamondId);
    long countByWorkerId(String workerId);
    List<WorkerDepositEarning> findByWorkerIdAndSettlementStatusOrderByDepositedDateAsc(String workerId, String settlementStatus);
    List<WorkerDepositEarning> findBySettlementStatus(String settlementStatus);
    List<WorkerDepositEarning> findByPaymentIdOrderByDepositedDateAsc(String paymentId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM WorkerDepositEarning e WHERE e.workerId = :workerId AND e.settlementStatus = 'UNPAID' ORDER BY e.depositedDate ASC")
    List<WorkerDepositEarning> lockUnpaidByWorkerId(@Param("workerId") String workerId);
}
