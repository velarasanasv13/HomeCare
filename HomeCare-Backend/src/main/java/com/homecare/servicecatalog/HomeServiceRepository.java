package com.homecare.servicecatalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface HomeServiceRepository extends JpaRepository<HomeService, Long> {
    List<HomeService> findByActiveTrue();
    List<HomeService> findByCategoryIdAndActiveTrue(Long categoryId);

    @Query("""
        SELECT s FROM HomeService s
        WHERE s.active = true
        AND (:categoryId IS NULL OR s.category.id = :categoryId)
        AND (:query IS NULL OR LOWER(s.name) LIKE LOWER(CONCAT('%', :query, '%'))
             OR LOWER(s.description) LIKE LOWER(CONCAT('%', :query, '%')))
        AND (:minPrice IS NULL OR s.basePrice >= :minPrice)
        AND (:maxPrice IS NULL OR s.basePrice <= :maxPrice)
        AND (:minRating IS NULL OR s.averageRating >= :minRating)
        AND (:emergencyOnly = false OR s.emergencyEligible = true)
        """)
    Page<HomeService> searchServices(
            @Param("categoryId") Long categoryId,
            @Param("query") String query,
            @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice,
            @Param("minRating") BigDecimal minRating,
            @Param("emergencyOnly") boolean emergencyOnly,
            Pageable pageable);
}
