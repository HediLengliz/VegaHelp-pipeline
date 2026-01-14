package com.vegaops.asset.repository;

import com.vegaops.asset.entity.StorageDevice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface StorageDeviceRepository extends JpaRepository<StorageDevice, UUID> {

    List<StorageDevice> findByAssetId(UUID assetId);

    void deleteByAssetId(UUID assetId);
}