package com.divyimpex.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "diamonds")
public class Diamond {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "serial_no", length = 100)
    private String serialNo;

    @Column(name = "batch_total_weight", precision = 12, scale = 4)
    private BigDecimal batchTotalWeight;

    @Column(nullable = false, length = 100)
    private String barcode;

    @Column(name = "rough_cut_no", nullable = false, length = 100)
    private String roughCutNo = "";

    @Column(name = "company_id", nullable = false, length = 64)
    private String companyId;

    @Column(name = "company_code", length = 64)
    private String companyCode;

    @Column(name = "company_name")
    private String companyName;

    @Column(length = 100)
    private String shape;

    @Column(length = 100)
    private String size;

    @Column(nullable = false, precision = 12, scale = 4)
    private BigDecimal weight = BigDecimal.ZERO;

    @Column(name = "scale_weight", precision = 12, scale = 4)
    private BigDecimal scaleWeight;

    @Column(name = "target_weight", precision = 12, scale = 4)
    private BigDecimal targetWeight;

    @Column(name = "actual_weight", precision = 12, scale = 4)
    private BigDecimal actualWeight;

    @Column(length = 64)
    private String perotick;

    @Column(length = 64)
    private String color;

    @Column(name = "received_date", length = 32)
    private String receivedDate;

    @Column(name = "received_by")
    private String receivedBy;

    @Column(name = "assigned_worker_id", length = 64)
    private String assignedWorkerId;

    @Column(name = "assigned_worker_name")
    private String assignedWorkerName;

    @Column(name = "assigned_date", length = 32)
    private String assignedDate;

    @Column(nullable = false, length = 32)
    private String status = "RECEIVED";

    @Column(name = "status_id")
    private Integer statusId;

    @Column(name = "completed_date", length = 32)
    private String completedDate;

    @Column(name = "completed_by")
    private String completedBy;

    @Column(name = "deposited_date", length = 32)
    private String depositedDate;

    @Column(name = "verified_date", length = 32)
    private String verifiedDate;

    @Column(name = "verified_by")
    private String verifiedBy;

    @Column(name = "dispatched_date", length = 32)
    private String dispatchedDate;

    @Column(name = "challan_no", length = 100)
    private String challanNo;

    @Column(name = "receiver_name")
    private String receiverName;

    @Column(name = "dispatch_remarks", columnDefinition = "TEXT")
    private String dispatchRemarks;

    @Column(columnDefinition = "TEXT")
    private String remarks;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getSerialNo() { return serialNo; }
    public void setSerialNo(String serialNo) { this.serialNo = serialNo; }

    public BigDecimal getBatchTotalWeight() { return batchTotalWeight; }
    public void setBatchTotalWeight(BigDecimal batchTotalWeight) { this.batchTotalWeight = batchTotalWeight; }

    public String getBarcode() { return barcode; }
    public void setBarcode(String barcode) { this.barcode = barcode; }

    public String getRoughCutNo() { return roughCutNo; }
    public void setRoughCutNo(String roughCutNo) { this.roughCutNo = roughCutNo; }

    public String getCompanyId() { return companyId; }
    public void setCompanyId(String companyId) { this.companyId = companyId; }

    public String getCompanyCode() { return companyCode; }
    public void setCompanyCode(String companyCode) { this.companyCode = companyCode; }

    public String getCompanyName() { return companyName; }
    public void setCompanyName(String companyName) { this.companyName = companyName; }

    public String getShape() { return shape; }
    public void setShape(String shape) { this.shape = shape; }

    public String getSize() { return size; }
    public void setSize(String size) { this.size = size; }

    public BigDecimal getWeight() { return weight; }
    public void setWeight(BigDecimal weight) { this.weight = weight; }

    public BigDecimal getScaleWeight() { return scaleWeight; }
    public void setScaleWeight(BigDecimal scaleWeight) { this.scaleWeight = scaleWeight; }

    public BigDecimal getTargetWeight() { return targetWeight; }
    public void setTargetWeight(BigDecimal targetWeight) { this.targetWeight = targetWeight; }

    public BigDecimal getActualWeight() { return actualWeight; }
    public void setActualWeight(BigDecimal actualWeight) { this.actualWeight = actualWeight; }

    public String getPerotick() { return perotick; }
    public void setPerotick(String perotick) { this.perotick = perotick; }

    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }

    public String getReceivedDate() { return receivedDate; }
    public void setReceivedDate(String receivedDate) { this.receivedDate = receivedDate; }

    public String getReceivedBy() { return receivedBy; }
    public void setReceivedBy(String receivedBy) { this.receivedBy = receivedBy; }

    public String getAssignedWorkerId() { return assignedWorkerId; }
    public void setAssignedWorkerId(String assignedWorkerId) { this.assignedWorkerId = assignedWorkerId; }

    public String getAssignedWorkerName() { return assignedWorkerName; }
    public void setAssignedWorkerName(String assignedWorkerName) { this.assignedWorkerName = assignedWorkerName; }

    public String getAssignedDate() { return assignedDate; }
    public void setAssignedDate(String assignedDate) { this.assignedDate = assignedDate; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getCompletedDate() { return completedDate; }
    public void setCompletedDate(String completedDate) { this.completedDate = completedDate; }

    public String getCompletedBy() { return completedBy; }
    public void setCompletedBy(String completedBy) { this.completedBy = completedBy; }

    public String getDepositedDate() { return depositedDate; }
    public void setDepositedDate(String depositedDate) { this.depositedDate = depositedDate; }

    public String getVerifiedDate() { return verifiedDate; }
    public void setVerifiedDate(String verifiedDate) { this.verifiedDate = verifiedDate; }

    public String getVerifiedBy() { return verifiedBy; }
    public void setVerifiedBy(String verifiedBy) { this.verifiedBy = verifiedBy; }

    public String getDispatchedDate() { return dispatchedDate; }
    public void setDispatchedDate(String dispatchedDate) { this.dispatchedDate = dispatchedDate; }

    public String getChallanNo() { return challanNo; }
    public void setChallanNo(String challanNo) { this.challanNo = challanNo; }

    public String getReceiverName() { return receiverName; }
    public void setReceiverName(String receiverName) { this.receiverName = receiverName; }

    public String getDispatchRemarks() { return dispatchRemarks; }
    public void setDispatchRemarks(String dispatchRemarks) { this.dispatchRemarks = dispatchRemarks; }

    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }

    public Integer getStatusId() { return statusId; }
    public void setStatusId(Integer statusId) { this.statusId = statusId; }
}
