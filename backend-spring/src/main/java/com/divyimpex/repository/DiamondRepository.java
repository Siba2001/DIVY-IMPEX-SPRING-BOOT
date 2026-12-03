package com.divyimpex.repository;

import com.divyimpex.entity.Diamond;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DiamondRepository extends JpaRepository<Diamond, String> {
    Optional<Diamond> findByBarcodeIgnoreCaseAndRoughCutNoIgnoreCase(String barcode, String roughCutNo);
    Optional<Diamond> findFirstByBarcodeIgnoreCase(String barcode);
}
