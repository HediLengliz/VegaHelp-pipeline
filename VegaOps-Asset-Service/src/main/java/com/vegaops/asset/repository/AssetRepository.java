package com.vegaops.asset.repository;

import com.vegaops.asset.entity.Asset;
import com.vegaops.asset.entity.enums.AssetStatus;
import com.vegaops.asset.entity.enums.AssetType;
import com.vegaops.asset.entity.enums.BitlockerStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AssetRepository extends JpaRepository<Asset, UUID>, JpaSpecificationExecutor<Asset> {

        Optional<Asset> findByAssetTag(String assetTag);

        List<Asset> findByHostname(String hostname);

        Optional<Asset> findBySerialNumber(String serialNumber);

        // AD Integration
        Optional<Asset> findByAdObjectGuid(String adObjectGuid);

        Optional<Asset> findBySuperOpsId(String superOpsId);

        /** All assets linked to SuperOps — for portal hardware sync. */
        List<Asset> findBySuperOpsIdIsNotNull();

        /** Assets linked to SuperOps but missing CPU data — candidates for hardware enrichment. */
        List<Asset> findBySuperOpsIdIsNotNullAndCpuNameIsNull();

        Page<Asset> findBySuperOpsClientId(String superOpsClientId, Pageable pageable);

        List<Asset> findBySuperOpsClientId(String superOpsClientId);

        Page<Asset> findByAssetType(AssetType assetType, Pageable pageable);

        Page<Asset> findByStatus(AssetStatus status, Pageable pageable);

        Page<Asset> findByAssignedUserId(String userId, Pageable pageable);

        Page<Asset> findByDepartment(String department, Pageable pageable);

        Page<Asset> findByLocation(String location, Pageable pageable);

        Page<Asset> findByManufacturer(String manufacturer, Pageable pageable);

        // Assigned assets
        @Query("SELECT a FROM Asset a WHERE a.assignedUserId IS NOT NULL")
        Page<Asset> findAssignedAssets(Pageable pageable);

        // Unassigned assets
        @Query("SELECT a FROM Asset a WHERE a.assignedUserId IS NULL")
        Page<Asset> findUnassignedAssets(Pageable pageable);

        // BitLocker enabled assets
        Page<Asset> findByBitlockerStatus(BitlockerStatus status, Pageable pageable);

        // Warranty queries
        @Query("SELECT a FROM Asset a WHERE a.warrantyEndDate BETWEEN :start AND :end")
        List<Asset> findAssetsWithWarrantyExpiringSoon(@Param("start") LocalDateTime start,
                        @Param("end") LocalDateTime end);

        // Low battery health
        @Query("SELECT a FROM Asset a WHERE a.hasBattery = true AND a.batteryHealthPercentage < :threshold")
        List<Asset> findAssetsWithLowBatteryHealth(@Param("threshold") int threshold);

        // Full text search
        @Query(value = "SELECT * FROM assets WHERE to_tsvector('english', hostname || ' ' || COALESCE(asset_tag, '') || ' ' || COALESCE(serial_number, '') || ' ' || COALESCE(manufacturer, '') || ' ' || COALESCE(model, '')) @@ plainto_tsquery('english', :query)", nativeQuery = true)
        Page<Asset> searchAssets(@Param("query") String query, Pageable pageable);

        // Count queries
        long countByStatus(AssetStatus status);

        long countByAssetType(AssetType assetType);

        @Query("SELECT COUNT(a) FROM Asset a WHERE a.bitlockerStatus = 'ENABLED'")
        long countWithBitlocker();

        @Query("SELECT COUNT(a) FROM Asset a WHERE a.warrantyEndDate > :now")
        long countUnderWarranty(@Param("now") LocalDateTime now);

        @Query("SELECT COUNT(a) FROM Asset a WHERE a.warrantyEndDate BETWEEN :now AND :thirtyDaysLater")
        long countWarrantyExpiringSoon(@Param("now") LocalDateTime now,
                        @Param("thirtyDaysLater") LocalDateTime thirtyDaysLater);

        // Statistics aggregations
        @Query("SELECT a.assetType, COUNT(a) FROM Asset a GROUP BY a.assetType")
        List<Object[]> countByAssetTypeGrouped();

        @Query("SELECT a.status, COUNT(a) FROM Asset a GROUP BY a.status")
        List<Object[]> countByStatusGrouped();

        @Query("SELECT a.department, COUNT(a) FROM Asset a WHERE a.department IS NOT NULL GROUP BY a.department")
        List<Object[]> countByDepartmentGrouped();

        @Query("SELECT a.location, COUNT(a) FROM Asset a WHERE a.location IS NOT NULL GROUP BY a.location")
        List<Object[]> countByLocationGrouped();

        @Query("SELECT a.manufacturer, COUNT(a) FROM Asset a WHERE a.manufacturer IS NOT NULL GROUP BY a.manufacturer ORDER BY COUNT(a) DESC")
        List<Object[]> countByManufacturerGrouped();

        @Query("SELECT AVG(a.batteryHealthPercentage) FROM Asset a WHERE a.hasBattery = true AND a.batteryHealthPercentage IS NOT NULL")
        Double averageBatteryHealth();

        // Stats queries — use these instead of findAll() to avoid full table scans
        @Query("SELECT a.osName, COUNT(a) FROM Asset a WHERE a.osName IS NOT NULL GROUP BY a.osName")
        List<Object[]> countByOsNameGrouped();

        @Query("SELECT COUNT(a) FROM Asset a WHERE a.createdAt > :start")
        long countCreatedAfter(@Param("start") LocalDateTime start);

        @Query("SELECT a FROM Asset a WHERE " +
                "lower(a.assignedUserName) = lower(:username) OR " +
                "lower(a.assignedUserEmail) = lower(:username) OR " +
                "lower(a.superOpsLoggedInUser) LIKE lower(concat('%', :username)) OR " +
                "lower(a.superOpsRequesterEmail) = lower(:username) OR " +
                "lower(a.superOpsRequesterName) = lower(:username)")
        List<Asset> findAssetsByUser(@Param("username") String username);
}