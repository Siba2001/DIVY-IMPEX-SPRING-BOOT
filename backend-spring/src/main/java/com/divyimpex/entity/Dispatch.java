package com.divyimpex.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "dispatches")
public class Dispatch {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "challan_no", nullable = false, length = 100)
    private String challanNo;

    @Column(name = "company_id", length = 64)
    private String companyId;

    @Column(name = "company_code", length = 64)
    private String companyCode;

    @Column(name = "company_name")
    private String companyName;

    @Column(name = "dispatch_date", length = 32)
    private String dispatchDate;

    @Column(name = "dispatch_time", length = 32)
    private String dispatchTime;

    @Column(name = "diamonds_count", nullable = false)
    private Integer diamondsCount = 0;

    @Column(name = "total_original_weight", precision = 12, scale = 4)
    private BigDecimal totalOriginalWeight;

    @Column(name = "total_actual_weight", precision = 12, scale = 4)
    private BigDecimal totalActualWeight;

    @Column(name = "receiver_name")
    private String receiverName;

    @Column(name = "dispatched_by")
    private String dispatchedBy;

    @Column(columnDefinition = "TEXT")
    private String remarks;

    @Column(name = "diamonds_snapshot", columnDefinition = "LONGTEXT")
    private String diamondsSnapshot;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getChallanNo() { return challanNo; }
    public void setChallanNo(String challanNo) { this.challanNo = challanNo; }

    public String getCompanyId() { return companyId; }
    public void setCompanyId(String companyId) { this.companyId = companyId; }

    public String getCompanyCode() { return companyCode; }
    public void setCompanyCode(String companyCode) { this.companyCode = companyCode; }

    public String getCompanyName() { return companyName; }
    public void setCompanyName(String companyName) { this.companyName = companyName; }

    public String getDispatchDate() { return dispatchDate; }
    public void setDispatchDate(String dispatchDate) { this.dispatchDate = dispatchDate; }

    public String getDispatchTime() { return dispatchTime; }
    public void setDispatchTime(String dispatchTime) { this.dispatchTime = dispatchTime; }

    public Integer getDiamondsCount() { return diamondsCount; }
    public void setDiamondsCount(Integer diamondsCount) { this.diamondsCount = diamondsCount; }

    public BigDecimal getTotalOriginalWeight() { return totalOriginalWeight; }
    public void setTotalOriginalWeight(BigDecimal totalOriginalWeight) { this.totalOriginalWeight = totalOriginalWeight; }

    public BigDecimal getTotalActualWeight() { return totalActualWeight; }
    public void setTotalActualWeight(BigDecimal totalActualWeight) { this.totalActualWeight = totalActualWeight; }

    public String getReceiverName() { return receiverName; }
    public void setReceiverName(String receiverName) { this.receiverName = receiverName; }

    public String getDispatchedBy() { return dispatchedBy; }
    public void setDispatchedBy(String dispatchedBy) { this.dispatchedBy = dispatchedBy; }

    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }

    public String getDiamondsSnapshot() { return diamondsSnapshot; }
    public void setDiamondsSnapshot(String diamondsSnapshot) { this.diamondsSnapshot = diamondsSnapshot; }
}
