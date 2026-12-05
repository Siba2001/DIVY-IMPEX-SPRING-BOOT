package com.divyimpex.repository;

import com.divyimpex.entity.Dispatch;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DispatchRepository extends JpaRepository<Dispatch, String> {
    long countByCompanyId(String companyId);
}
