package com.vegaops.asset.repository;

import com.vegaops.asset.entity.AssetHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AssetHistoryRepository extends JpaRepository<AssetHistory, UUID> {

    List<AssetHistory> findByAssetIdOrderByTimestampDesc(UUID assetId);

    Page<AssetHistory> findByAssetId(UUID assetId, Pageable pageable);

    List<AssetHistory> findByPerformedById(String userId);

    List<AssetHistory> findByAction(String action);
}