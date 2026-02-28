package com.vegaops.ticketservice.repository;

import com.vegaops.ticketservice.entity.TicketComment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TicketCommentRepository extends JpaRepository<TicketComment, UUID> {
    // Find all comments for a ticket, ordered by creation time ascending
    List<TicketComment> findByTicketIdOrderByCreatedAtAsc(UUID ticketId);
    // Find all public comments for a ticket, ordered by creation time ascending
    List<TicketComment> findByTicketIdAndIsPublicTrueOrderByCreatedAtAsc(UUID ticketId);
    // Paginated fetch of comments for a ticket
    Page<TicketComment> findByTicketId(UUID ticketId, Pageable pageable);
    // Find comments by author ID
    List<TicketComment> findByAuthorId(String authorId);
    // Paginated fetch of public comments for a ticket
    @Query("SELECT COUNT(c) FROM TicketComment c WHERE c.ticket.id = :ticketId")
    long countByTicketId(@Param("ticketId") UUID ticketId);
    // Count of public comments for a ticket
    @Query("SELECT COUNT(c) FROM TicketComment c WHERE c.ticket.id = :ticketId AND c.isPublic = true")
    long countPublicByTicketId(@Param("ticketId") UUID ticketId);

}
