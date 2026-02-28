package com.vegaops.ticketservice.repository;
import com.vegaops.ticketservice.entity.TicketAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TicketAttachmentRepository extends JpaRepository<TicketAttachment, UUID>{
    // Find all attachments for a ticket
    List<TicketAttachment> findByTicketId(UUID ticketId);
    // Count of attachments for a ticket
    @Query("SELECT COUNT(a) FROM TicketAttachment a WHERE a.ticket.id = :ticketId")
    long countByTicketId(@Param("ticketId") UUID ticketId);
    // Total file size of attachments for a ticket
    @Query("SELECT SUM(a.fileSize) FROM TicketAttachment a WHERE a.ticket.id = :ticketId")
    Long totalFileSizeByTicketId(@Param("ticketId") UUID ticketId);
}
