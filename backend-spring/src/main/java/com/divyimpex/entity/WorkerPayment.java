package com.divyimpex.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "worker_payments")
public class WorkerPayment {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "worker_id", nullable = false, length = 64)
    private String workerId;

    @Column(name = "worker_name", nullable = false)
    private String workerName;

    @Column(name = "payment_cycle", nullable = false)
    private Integer paymentCycle;

    @Column(name = "total_deposits_count", nullable = false)
    private Integer totalDepositsCount = 0;

    @Column(name = "total_settled_weight", nullable = false, precision = 12, scale = 4)
    private BigDecimal totalSettledWeight = BigDecimal.ZERO;

    @Column(name = "applied_rates_summary")
    private String appliedRatesSummary;

    @Column(name = "total_paid_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalPaidAmount = BigDecimal.ZERO;

    @Column(name = "payment_date", nullable = false, length = 32)
    private String paymentDate;

    @Column(name = "payment_method", nullable = false, length = 64)
    private String paymentMethod;

    @Column(name = "transaction_reference", length = 128)
    private String transactionReference;

    @Column(columnDefinition = "TEXT")
    private String remarks;

    @Column(name = "payment_status", nullable = false, length = 32)
    private String paymentStatus = "PAID";

    @Column(name = "paid_by")
    private String paidBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getWorkerId() { return workerId; }
    public void setWorkerId(String workerId) { this.workerId = workerId; }

    public String getWorkerName() { return workerName; }
    public void setWorkerName(String workerName) { this.workerName = workerName; }

    public Integer getPaymentCycle() { return paymentCycle; }
    public void setPaymentCycle(Integer paymentCycle) { this.paymentCycle = paymentCycle; }

    public Integer getTotalDepositsCount() { return totalDepositsCount; }
    public void setTotalDepositsCount(Integer totalDepositsCount) { this.totalDepositsCount = totalDepositsCount; }

    public BigDecimal getTotalSettledWeight() { return totalSettledWeight; }
    public void setTotalSettledWeight(BigDecimal totalSettledWeight) { this.totalSettledWeight = totalSettledWeight; }

    public String getAppliedRatesSummary() { return appliedRatesSummary; }
    public void setAppliedRatesSummary(String appliedRatesSummary) { this.appliedRatesSummary = appliedRatesSummary; }

    public BigDecimal getTotalPaidAmount() { return totalPaidAmount; }
    public void setTotalPaidAmount(BigDecimal totalPaidAmount) { this.totalPaidAmount = totalPaidAmount; }

    public String getPaymentDate() { return paymentDate; }
    public void setPaymentDate(String paymentDate) { this.paymentDate = paymentDate; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getTransactionReference() { return transactionReference; }
    public void setTransactionReference(String transactionReference) { this.transactionReference = transactionReference; }

    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }

    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }

    public String getPaidBy() { return paidBy; }
    public void setPaidBy(String paidBy) { this.paidBy = paidBy; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
