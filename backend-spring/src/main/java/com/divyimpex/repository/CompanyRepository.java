package com.divyimpex.repository;

import com.divyimpex.entity.Company;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyRepository extends JpaRepository<Company, String> {
    Optional<Company> findByCodeIgnoreCase(String code);
    Optional<Company> findByNameIgnoreCase(String name);
}
