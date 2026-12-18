package com.divyimpex.repository;

import com.divyimpex.entity.Diamond;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DiamondRepository extends JpaRepository<Diamond, String> {
    Optional<Diamond> findByBarcodeIgnoreCaseAndRoughCutNoIgnoreCase(String barcode, String roughCutNo);
    Optional<Diamond> findFirstByBarcodeIgnoreCase(String barcode);
    List<Diamond> findByStatusId(Integer statusId);
    List<Diamond> findByStatusIgnoreCase(String status);
    Page<Diamond> findByStatusIgnoreCase(String status, Pageable pageable);
    Page<Diamond> findByCompanyId(String companyId, Pageable pageable);
    long countByAssignedWorkerId(String assignedWorkerId);
    long countByCompanyId(String companyId);
}
