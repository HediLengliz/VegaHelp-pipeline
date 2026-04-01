package com.vegaops.ticketservice.repository;

import com.vegaops.ticketservice.entity.SuperOpsTechnicianCache;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SuperOpsTechnicianCacheRepository extends JpaRepository<SuperOpsTechnicianCache, UUID> {
    Optional<SuperOpsTechnicianCache> findByUserId(String userId);
    List<SuperOpsTechnicianCache> findAllByOrderByFirstNameAsc();
}
