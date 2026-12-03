package com.divyimpex.repository;

import com.divyimpex.entity.History;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HistoryRepository extends JpaRepository<History, String> {
    List<History> findByBarcodeIgnoreCaseOrDiamondIdIgnoreCase(String barcode, String diamondId);

    @Modifying
    @Query("UPDATE History h SET h.barcode = :newBarcode WHERE UPPER(h.barcode) = UPPER(:oldBarcode) OR h.diamondId = :diamondId")
    int updateBarcodeForDiamond(@Param("diamondId") String diamondId,
                                @Param("oldBarcode") String oldBarcode,
                                @Param("newBarcode") String newBarcode);
}
