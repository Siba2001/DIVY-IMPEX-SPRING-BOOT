package com.divyimpex.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "histories")
public class History {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "diamond_id", length = 64)
    private String diamondId;

    @Column(length = 100)
    private String barcode;

    @Column(nullable = false)
    private String action;

    @Column(name = "performed_by")
    private String performedBy;

    @Column(length = 32)
    private String date;

    @Column(length = 32)
    private String time;

    @Column(columnDefinition = "TEXT")
    private String remarks;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getDiamondId() { return diamondId; }
    public void setDiamondId(String diamondId) { this.diamondId = diamondId; }

    public String getBarcode() { return barcode; }
    public void setBarcode(String barcode) { this.barcode = barcode; }

    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }

    public String getPerformedBy() { return performedBy; }
    public void setPerformedBy(String performedBy) { this.performedBy = performedBy; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public String getTime() { return time; }
    public void setTime(String time) { this.time = time; }

    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
}
