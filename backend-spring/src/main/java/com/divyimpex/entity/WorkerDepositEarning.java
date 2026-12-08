package com.divyimpex.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "worker_deposit_earnings")
public class WorkerDepositEarning {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "worker_id", nullable = false, length = 64)
    private String workerId;

    @Column(name = "diamond_id", nullable = false, unique = true, length = 64)
    private String diamondId;

    @Column(nullable = false, length = 100)
    private String barcode;

    @Column(length = 64)
    private String shape;

    @Column(name = "deposited_date", nullable = false, length = 32)
    private String depositedDate;

    @Column(name = "deposited_weight", nullable = false, precision = 12, scale = 4)
    private BigDecimal depositedWeight;

    @Column(name = "applied_rate", nullable = false, precision = 12, scale = 2)
    private BigDecimal appliedRate;

    @Column(name = "earning_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal earningAmount;

    @Column(name = "settlement_status", nullable = false, length = 32)
    private String settlementStatus = "UNPAID";

    @Column(name = "payment_id", length = 64)
    private String paymentId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getWorkerId() { return workerId; }
    public void setWorkerId(String workerId) { this.workerId = workerId; }

    public String getDiamondId() { return diamondId; }
    public void setDiamondId(String diamondId) { this.diamondId = diamondId; }

    public String getBarcode() { return barcode; }
    public void setBarcode(String barcode) { this.barcode = barcode; }

    public String getShape() { return shape; }
    public void setShape(String shape) { this.shape = shape; }

    public String getDepositedDate() { return depositedDate; }
    public void setDepositedDate(String depositedDate) { this.depositedDate = depositedDate; }

    public BigDecimal getDepositedWeight() { return depositedWeight; }
    public void setDepositedWeight(BigDecimal depositedWeight) { this.depositedWeight = depositedWeight; }

    public BigDecimal getAppliedRate() { return appliedRate; }
    public void setAppliedRate(BigDecimal appliedRate) { this.appliedRate = appliedRate; }

    public BigDecimal getEarningAmount() { return earningAmount; }
    public void setEarningAmount(BigDecimal earningAmount) { this.earningAmount = earningAmount; }

    public String getSettlementStatus() { return settlementStatus; }
    public void setSettlementStatus(String settlementStatus) { this.settlementStatus = settlementStatus; }

    public String getPaymentId() { return paymentId; }
    public void setPaymentId(String paymentId) { this.paymentId = paymentId; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
