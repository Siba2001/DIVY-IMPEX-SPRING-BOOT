package com.divyimpex.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "worker_shape_rates",
        uniqueConstraints = @UniqueConstraint(name = "uk_wsr_worker_shape", columnNames = {"worker_id", "shape"})
)
public class WorkerShapeRate {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "worker_id", nullable = false, length = 64)
    private String workerId;

    @Column(nullable = false, length = 64)
    private String shape;

    @Column(name = "rate_per_carat", nullable = false, precision = 12, scale = 2)
    private BigDecimal ratePerCarat = BigDecimal.ZERO;

    @Column(name = "updated_by", length = 255)
    private String updatedBy;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getWorkerId() { return workerId; }
    public void setWorkerId(String workerId) { this.workerId = workerId; }

    public String getShape() { return shape; }
    public void setShape(String shape) { this.shape = shape; }

    public BigDecimal getRatePerCarat() { return ratePerCarat; }
    public void setRatePerCarat(BigDecimal ratePerCarat) { this.ratePerCarat = ratePerCarat; }

    public String getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(String updatedBy) { this.updatedBy = updatedBy; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
