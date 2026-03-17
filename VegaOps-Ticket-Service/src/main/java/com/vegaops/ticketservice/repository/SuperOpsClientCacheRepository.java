package com.vegaops.ticketservice.repository;

import com.vegaops.ticketservice.entity.SuperOpsClientCache;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SuperOpsClientCacheRepository extends JpaRepository<SuperOpsClientCache, UUID> {
    Optional<SuperOpsClientCache> findByAccountId(String accountId);
    List<SuperOpsClientCache> findAllByOrderByNameAsc();
}
