package com.divyimpex.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "workers")
public class Worker {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "employee_id", nullable = false, unique = true, length = 64)
    private String employeeId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, length = 100)
    private String department = "General";

    @Column(length = 20)
    private String phone;

    @Column(nullable = false, length = 32)
    private String status = "ACTIVE";

    @Column(name = "payment_rate", nullable = false, precision = 12, scale = 2)
    private BigDecimal paymentRate = BigDecimal.ZERO;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getEmployeeId() { return employeeId; }
    public void setEmployeeId(String employeeId) { this.employeeId = employeeId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public BigDecimal getPaymentRate() { return paymentRate; }
    public void setPaymentRate(BigDecimal paymentRate) { this.paymentRate = paymentRate != null ? paymentRate : BigDecimal.ZERO; }
}
