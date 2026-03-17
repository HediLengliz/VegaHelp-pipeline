package com.vegaops.ticketservice.repository;

import com.vegaops.ticketservice.entity.SuperOpsCompanyMapping;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SuperOpsCompanyMappingRepository extends JpaRepository<SuperOpsCompanyMapping, UUID> {
    Optional<SuperOpsCompanyMapping> findByVegaOpsCompanyId(String vegaOpsCompanyId);
    Optional<SuperOpsCompanyMapping> findBySuperOpsClientId(String superOpsClientId);
    List<SuperOpsCompanyMapping> findAllByOrderByVegaOpsCompanyNameAsc();
    boolean existsByVegaOpsCompanyId(String vegaOpsCompanyId);
}
