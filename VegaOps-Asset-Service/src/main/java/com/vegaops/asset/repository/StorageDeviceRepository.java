package com.vegaops.asset.repository;

import com.vegaops.asset.entity.StorageDevice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Repository
public interface StorageDeviceRepository extends JpaRepository<StorageDevice, UUID> {

    List<StorageDevice> findByAssetId(UUID assetId);

    @Modifying
    @Transactional
    @Query("DELETE FROM StorageDevice sd WHERE sd.asset.id = :assetId")
    void deleteByAssetId(@Param("assetId") UUID assetId);
}