package com.divyimpex.repository;

import com.divyimpex.entity.DiamondStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DiamondStatusRepository extends JpaRepository<DiamondStatus, Integer> {
    Optional<DiamondStatus> findByCodeIgnoreCase(String code);
    List<DiamondStatus> findAllByOrderBySortOrderAsc();
}
