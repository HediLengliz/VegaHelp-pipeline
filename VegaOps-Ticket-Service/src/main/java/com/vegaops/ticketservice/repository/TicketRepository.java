package com.vegaops.ticketservice.repository;

import com.vegaops.ticketservice.entity.Ticket;
import com.vegaops.ticketservice.entity.enums.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, UUID> {

    Optional<Ticket> findByTicketNumber(String ticketNumber);

    Optional<Ticket> findBySuperOpsTicketId(String superOpsTicketId);

    @Modifying
    @Transactional
    @Query("UPDATE Ticket t SET t.superOpsTicketId = :superOpsTicketId, t.superOpsDisplayId = :displayId WHERE t.id = :id")
    void linkToSuperOps(@Param("id") UUID id,
            @Param("superOpsTicketId") String superOpsTicketId,
            @Param("displayId") String displayId);

    Page<Ticket> findByRequesterId(String requesterId, Pageable pageable);

    Page<Ticket> findByAssigneeId(String assigneeId, Pageable pageable);

    Page<Ticket> findByTeamId(String teamId, Pageable pageable);

    Page<Ticket> findByStatus(TicketStatus status, Pageable pageable);

    Page<Ticket> findByPriority(TicketPriority priority, Pageable pageable);

    Page<Ticket> findByStatusIn(List<TicketStatus> statuses, Pageable pageable);

    // Open tickets (not terminal)
    @Query("SELECT t FROM Ticket t WHERE t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED')")
    Page<Ticket> findAllOpenTickets(Pageable pageable);

    @Query("SELECT t FROM Ticket t WHERE t.assigneeId = :assigneeId AND t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED')")
    Page<Ticket> findOpenTicketsByAssignee(@Param("assigneeId") String assigneeId, Pageable pageable);

    @Query("SELECT t FROM Ticket t WHERE t.teamId = :teamId AND t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED')")
    Page<Ticket> findOpenTicketsByTeam(@Param("teamId") String teamId, Pageable pageable);

    @Query("SELECT t FROM Ticket t WHERE t.requesterId = :requesterId AND t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED')")
    Page<Ticket> findOpenTicketsByRequester(@Param("requesterId") String requesterId, Pageable pageable);

    // Unassigned tickets
    @Query("SELECT t FROM Ticket t WHERE t.assigneeId IS NULL AND t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED')")
    Page<Ticket> findUnassignedTickets(Pageable pageable);

    // SLA breach queries
    @Query("SELECT t FROM Ticket t WHERE t.slaResponseDeadline < :now AND t.firstResponseAt IS NULL AND t.slaResponseBreached = false AND t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED')")
    List<Ticket> findTicketsBreachingResponseSla(@Param("now") LocalDateTime now);

    @Query("SELECT t FROM Ticket t WHERE t.slaResolutionDeadline < :now AND t.resolvedAt IS NULL AND t.slaResolutionBreached = false AND t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED')")
    List<Ticket> findTicketsBreachingResolutionSla(@Param("now") LocalDateTime now);

    @Query("SELECT t FROM Ticket t WHERE t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED') AND (t.slaResponseBreached = true OR t.slaResolutionBreached = true)")
    Page<Ticket> findSlaBreachedTickets(Pageable pageable);

    @Query("SELECT t FROM Ticket t WHERE t.slaResolutionDeadline < :now AND t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED')")
    Page<Ticket> findOverdueTickets(@Param("now") LocalDateTime now, Pageable pageable);

    // statistics queries
    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED')")
    long countOpenTickets();

    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.status IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED')")
    long countClosedTickets();

    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.assigneeId = :assigneeId AND t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED')")
    long countOpenByAssignee(@Param("assigneeId") String assigneeId);

    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.createdAt >= :since")
    long countCreatedSince(@Param("since") LocalDateTime since);

    // average times in hours
    @Query(value = "SELECT AVG(EXTRACT(EPOCH FROM (t.resolved_at - t.created_at)) / 3600) FROM tickets t WHERE t.resolved_at IS NOT NULL AND t.created_at >= :since", nativeQuery = true)
    Double averageResolutionTimeHours(@Param("since") LocalDateTime since);

    @Query(value = "SELECT AVG(EXTRACT(EPOCH FROM (t.first_response_at - t.created_at)) / 3600) FROM tickets t WHERE t.first_response_at IS NOT NULL AND t.created_at >= :since", nativeQuery = true)
    Double averageFirstResponseTimeHours(@Param("since") LocalDateTime since);

    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.resolvedAt >= :since")
    long countResolvedSince(@Param("since") LocalDateTime since);

    @Query("SELECT COUNT(t) FROM Ticket t WHERE (t.slaResponseBreached = true OR t.slaResolutionBreached = true) AND t.createdAt >= :since")
    long countSlaBreachedSince(@Param("since") LocalDateTime since);

    @Query("SELECT t.status, COUNT(t) FROM Ticket t GROUP BY t.status")
    List<Object[]> countByStatus();

    @Query("SELECT t.priority, COUNT(t) FROM Ticket t WHERE t.status NOT IN ('RESOLVED', 'RESOLVED_NO_USER_RESPONSE', 'CLOSED', 'CANCELLED') GROUP BY t.priority")
    List<Object[]> countOpenByPriority();

    @Query("SELECT t.category, COUNT(t) FROM Ticket t WHERE t.createdAt >= :since GROUP BY t.category ORDER BY COUNT(t) DESC")
    List<Object[]> countByCategory(@Param("since") LocalDateTime since);

    @Query("SELECT t.assigneeId, t.assigneeName, COUNT(t) FROM Ticket t WHERE t.assigneeId IS NOT NULL GROUP BY t.assigneeId, t.assigneeName ORDER BY COUNT(t) DESC")
    List<Object[]> countByAssignee(Pageable pageable);

    @Query("SELECT t.teamId, t.teamName, COUNT(t) FROM Ticket t WHERE t.teamId IS NOT NULL GROUP BY t.teamId, t.teamName ORDER BY COUNT(t) DESC")
    List<Object[]> countByTeam();

    // Full-text search using PostgreSQL's tsvector and tsquery
    @Query(value = "SELECT * FROM tickets WHERE to_tsvector('english', subject || ' ' || COALESCE(description, '')) @@ plainto_tsquery('english', :query) ORDER BY created_at DESC", countQuery = "SELECT COUNT(*) FROM tickets WHERE to_tsvector('english', subject || ' ' || COALESCE(description, '')) @@ plainto_tsquery('english', :query)", nativeQuery = true)
    Page<Ticket> searchFullText(@Param("query") String query, Pageable pageable);

    // SLA breach updates
    @Modifying
    @Query("UPDATE Ticket t SET t.slaResponseBreached = true WHERE t.id IN :ids")
    void markResponseSlaBreached(@Param("ids") List<UUID> ids);

    @Modifying
    @Query("UPDATE Ticket t SET t.slaResolutionBreached = true WHERE t.id IN :ids")
    void markResolutionSlaBreached(@Param("ids") List<UUID> ids);

    Page<Ticket> findByComplianceViolationTrue(Pageable pageable);

    Page<Ticket> findByComplianceViolationTrueAndComplianceFiledBy(String complianceFiledBy, Pageable pageable);

    Page<Ticket> findBySuperOpsClientId(String superOpsClientId, Pageable pageable);
}
