package com.vegaops.ticketservice.repository;

import com.vegaops.ticketservice.entity.SuperOpsRequesterCache;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SuperOpsRequesterCacheRepository extends JpaRepository<SuperOpsRequesterCache, UUID> {
    Optional<SuperOpsRequesterCache> findByUserId(String userId);
    List<SuperOpsRequesterCache> findByClientIdOrderByFirstNameAsc(String clientId);
    List<SuperOpsRequesterCache> findAllByOrderByClientIdAscFirstNameAsc();
    long countByClientId(String clientId);
}
