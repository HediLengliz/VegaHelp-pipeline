package com.vegaops.asset.repository;

import com.vegaops.asset.entity.BitlockerKey;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BitlockerKeyRepository extends JpaRepository<BitlockerKey, UUID> {

    Optional<BitlockerKey> findByRecoveryKeyId(String recoveryKeyId);

    List<BitlockerKey> findByAssetId(UUID assetId);

    Optional<BitlockerKey> findByAssetTag(String assetTag);

    Optional<BitlockerKey> findByHostname(String hostname);

    boolean existsByAssetId(UUID assetId);

    void deleteByAssetId(UUID assetId);
}