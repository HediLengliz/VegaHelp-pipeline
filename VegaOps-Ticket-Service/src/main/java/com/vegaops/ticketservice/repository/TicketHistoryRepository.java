package com.vegaops.ticketservice.repository;

import com.vegaops.ticketservice.entity.TicketHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;


@Repository
public interface TicketHistoryRepository extends JpaRepository<TicketHistory, UUID> {
    // Find all history entries for a ticket, ordered by creation time descending
    List<TicketHistory> findByTicketIdOrderByCreatedAtDesc(UUID ticketId);
    // Paginated fetch of history entries for a ticket
    Page<TicketHistory> findByTicketId(UUID ticketId, Pageable pageable);
    // Find history entries by ticket number, ordered by creation time descending
    List<TicketHistory> findByTicketNumberOrderByCreatedAtDesc(String ticketNumber);
    // Find history entries by performer ID
    List<TicketHistory> findByPerformedById(String performedById);
}
