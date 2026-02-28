package com.vegaops.ticketservice.repository;
import com.vegaops.ticketservice.entity.SlaPolicy;
import com.vegaops.ticketservice.entity.enums.TicketPriority;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SlaPolicyRepository extends JpaRepository<SlaPolicy, UUID> {
   // Find enabled SLA policy by ticket priority
    Optional<SlaPolicy> findByPriorityAndEnabledTrue(TicketPriority priority);
   // Find all enabled SLA policies
    List<SlaPolicy> findByEnabledTrue();
   // Find SLA policy by name
    Optional<SlaPolicy> findByName(String name);
}
