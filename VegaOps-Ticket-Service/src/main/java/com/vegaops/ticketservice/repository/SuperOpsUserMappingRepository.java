package com.vegaops.ticketservice.repository;

import com.vegaops.ticketservice.entity.SuperOpsUserMapping;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SuperOpsUserMappingRepository extends JpaRepository<SuperOpsUserMapping, UUID> {
    Optional<SuperOpsUserMapping> findBySuperOpsUserId(String superOpsUserId);
    Optional<SuperOpsUserMapping> findByVegaOpsUserId(String vegaOpsUserId);
    List<SuperOpsUserMapping> findByMappingType(String mappingType);
    List<SuperOpsUserMapping> findBySuperOpsClientId(String superOpsClientId);
    void deleteBySuperOpsUserId(String superOpsUserId);
}
