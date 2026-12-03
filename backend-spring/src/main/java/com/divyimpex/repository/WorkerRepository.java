package com.divyimpex.repository;

import com.divyimpex.entity.Worker;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkerRepository extends JpaRepository<Worker, String> {
    Optional<Worker> findByEmployeeIdIgnoreCase(String employeeId);
    Optional<Worker> findByPhoneAndNameIgnoreCase(String phone, String name);
}
