package com.vegaops.ticketservice.service;

import com.vegaops.ticketservice.dto.request.*;
import com.vegaops.ticketservice.dto.response.*;
import com.vegaops.ticketservice.entity.enums.*;
import com.vegaops.ticketservice.entity.*;
import com.vegaops.ticketservice.event.TicketEventPublisher;
import com.vegaops.ticketservice.exception.TicketNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.vegaops.ticketservice.repository.*;

import com.vegaops.ticketservice.elasticsearch.TicketDocument;
import com.vegaops.ticketservice.elasticsearch.TicketSearchRepository;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class TicketService {

    private final TicketRepository ticketRepository;
    private final TicketCommentRepository commentRepository;
    private final TicketAttachmentRepository attachmentRepository;
    private final SlaPolicyRepository slaPolicyRepository;
    private final TicketNumberGenerator ticketNumberGenerator;
    private final TicketEventPublisher eventPublisher;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;
    private final SuperOpsSyncService superOpsSyncService;
    private final TicketIndexService ticketIndexService;
    private final TicketCacheService ticketCacheService;
    private final TicketSearchRepository ticketSearchRepository;

    // CREATE TICKET
    public TicketResponse createTicket(CreateTicketRequest request, String userId, String userName, String userEmail) {
        log.info("Creating ticket for user: {} - Subject: {}", userId, request.getSubject());

        // Generate ticket number
        String ticketNumber = ticketNumberGenerator.generate();

        // Calculate SLA deadlines
        SlaPolicy slaPolicy = slaPolicyRepository.findByPriorityAndEnabledTrue(request.getPriority())
                .orElse(null);

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime responseDeadline = calculateSlaDeadline(now, request.getPriority().getResponseTimeHours());
        LocalDateTime resolutionDeadline = calculateSlaDeadline(now, request.getPriority().getResolutionTimeHours());

        if (slaPolicy != null) {
            responseDeadline = now.plusMinutes(slaPolicy.getResponseTimeMinutes());
            resolutionDeadline = now.plusMinutes(slaPolicy.getResolutionTimeMinutes());
        }

        // Build ticket
        Ticket ticket = Ticket.builder()
                .ticketNumber(ticketNumber)
                .subject(request.getSubject())
                .description(request.getDescription())
                .status(TicketStatus.NEW)
                .priority(request.getPriority())
                .category(request.getCategory())
                .source(request.getSource() != null ? request.getSource() : TicketSource.WEB_PORTAL)
                // Requester
                .requesterId(request.getRequesterId() != null ? request.getRequesterId() : userId)
                .requesterName(request.getRequesterName() != null ? request.getRequesterName() : userName)
                .requesterEmail(request.getRequesterEmail() != null ? request.getRequesterEmail() : userEmail)
                .requesterDepartment(request.getRequesterDepartment())
                .requesterPhone(request.getRequesterPhone())
                .requesterLocation(request.getRequesterLocation())
                // Assignment
                .assigneeId(request.getAssigneeId())
                .assigneeName(request.getAssigneeName())
                .teamId(request.getTeamId())
                .teamName(request.getTeamName())
                // SLA
                .slaResponseDeadline(responseDeadline)
                .slaResolutionDeadline(resolutionDeadline)
                .slaResponseBreached(false)
                .slaResolutionBreached(false)
                // Related
                .assetId(request.getAssetId())
                .assetName(request.getAssetName())
                .relatedTicketId(request.getRelatedTicketId())
                .parentTicketId(request.getParentTicketId())
                // Tags
                .tags(request.getTags() != null ? request.getTags() : new ArrayList<>())
                // Custom fields
                .customFields(serializeCustomFields(request.getCustomFields()))
                // SuperOps
                .superOpsClientId(request.getSuperOpsClientId())
                .superOpsRequesterId(request.getSuperOpsRequesterId())
                .superOpsTechnicianId(request.getSuperOpsTechnicianId())
                // Audit
                .createdBy(userId)
                .build();

        ticket = ticketRepository.save(ticket);

        // Record history
        auditService.log(ticket.getId(), ticket.getTicketNumber(), "CREATED", "ticket", null, ticketNumber, userId,
                userName, "Ticket created");

        // Publish event
        eventPublisher.publishTicketCreated(ticket);

        // Push to SuperOps asynchronously (non-blocking)
        superOpsSyncService.pushNewTicket(ticket);

        // Index in Elasticsearch and evict cache
        ticketIndexService.index(ticket);
        ticketCacheService.evict();

        log.info("Ticket created: {}", ticketNumber);
        return mapToResponse(ticket);
    }

    // GET TICKET
    @Transactional(readOnly = true)
    public TicketResponse getTicket(UUID id) {
        Ticket ticket = findTicketById(id);
        return mapToResponse(ticket);
    }

    @Transactional(readOnly = true)
    public TicketResponse getTicketByNumber(String ticketNumber) {
        Ticket ticket = ticketRepository.findByTicketNumber(ticketNumber)
                .orElseThrow(() -> new TicketNotFoundException("Ticket not found: " + ticketNumber));
        return mapToResponse(ticket);
    }

    @Transactional(readOnly = true)
    public TicketDetailResponse getTicketDetail(UUID id) {
        Ticket ticket = findTicketById(id);
        return mapToDetailResponse(ticket);
    }

    @Transactional(readOnly = true)
    public TicketDetailResponse getTicketDetailByNumber(String ticketNumber) {
        Ticket ticket = ticketRepository.findByTicketNumber(ticketNumber)
                .orElseThrow(() -> new TicketNotFoundException("Ticket not found: " + ticketNumber));
        return mapToDetailResponse(ticket);
    }

    // UPDATE TICKET
    public TicketResponse updateTicket(UUID id, UpdateTicketRequest request, String userId, String userName) {
        Ticket ticket = findTicketById(id);
        log.info("Updating ticket: {} by user: {}", ticket.getTicketNumber(), userId);

        // Track changes
        if (request.getSubject() != null && !request.getSubject().equals(ticket.getSubject())) {
            auditService.log(ticket.getId(), ticket.getTicketNumber(), "UPDATED", "subject", ticket.getSubject(),
                    request.getSubject(), userId, userName,
                    null);
            ticket.setSubject(request.getSubject());
        }

        if (request.getDescription() != null) {
            ticket.setDescription(request.getDescription());
        }

        if (request.getStatus() != null && request.getStatus() != ticket.getStatus()) {
            updateTicketStatus(ticket, request.getStatus(), userId, userName);
        }

        if (request.getPriority() != null && request.getPriority() != ticket.getPriority()) {
            auditService.log(ticket.getId(), ticket.getTicketNumber(), "PRIORITY_CHANGED", "priority",
                    ticket.getPriority().name(), request.getPriority().name(), userId, userName, null);
            ticket.setPriority(request.getPriority());
            // Recalculate SLA
            ticket.setSlaResponseDeadline(
                    calculateSlaDeadline(ticket.getCreatedAt(), request.getPriority().getResponseTimeHours()));
            ticket.setSlaResolutionDeadline(
                    calculateSlaDeadline(ticket.getCreatedAt(), request.getPriority().getResolutionTimeHours()));
        }

        if (request.getCategory() != null && request.getCategory() != ticket.getCategory()) {
            auditService.log(ticket.getId(), ticket.getTicketNumber(), "UPDATED", "category",
                    ticket.getCategory().name(), request.getCategory().name(), userId, userName, null);
            ticket.setCategory(request.getCategory());
        }

        if (request.getResolution() != null) {
            ticket.setResolution(request.getResolution());
            ticket.setResolutionCode(request.getResolutionCode());
            ticket.setRootCause(request.getRootCause());
        }

        if (request.getTags() != null) {
            ticket.setTags(request.getTags());
        }

        if (request.getCustomFields() != null) {
            ticket.setCustomFields(serializeCustomFields(request.getCustomFields()));
        }

        if (request.getAssetId() != null) {
            ticket.setAssetId(request.getAssetId());
            ticket.setAssetName(request.getAssetName());
        }

        // Add internal note if provided
        if (request.getInternalNote() != null && !request.getInternalNote().isEmpty()) {
            addCommentInternal(ticket, request.getInternalNote(), false, userId, userName, null);
        }

        if (request.getSatisfactionRating() != null) {
            ticket.setSatisfactionRating(request.getSatisfactionRating());
        }

        if (request.getSatisfactionComment() != null) {
            ticket.setSatisfactionComment(request.getSatisfactionComment());
        }

        ticket.setUpdatedBy(userId);
        ticket = ticketRepository.save(ticket);

        eventPublisher.publishTicketUpdated(ticket);
        superOpsSyncService.pushStatusUpdate(ticket);
        superOpsSyncService.pushFieldUpdate(ticket);

        // Re-index and evict cache
        ticketIndexService.index(ticket);
        ticketCacheService.evictTicket(ticket.getId().toString(), ticket.getTicketNumber());

        return mapToResponse(ticket);
    }

    // ASSIGN TICKET
    public TicketResponse assignTicket(UUID id, AssignTicketRequest request, String userId, String userName) {
        Ticket ticket = findTicketById(id);
        log.info("Assigning ticket: {} to: {}", ticket.getTicketNumber(), request.getAssigneeName());

        String oldAssignee = ticket.getAssigneeName();

        ticket.setAssigneeId(request.getAssigneeId());
        ticket.setAssigneeName(request.getAssigneeName());
        ticket.setAssigneeEmail(request.getAssigneeEmail());
        ticket.setTeamId(request.getTeamId());
        ticket.setTeamName(request.getTeamName());

        // Update status to ASSIGNED if currently NEW or UNASSIGNED
        if (ticket.getStatus() == TicketStatus.NEW || ticket.getStatus() == TicketStatus.UNASSIGNED) {
            updateTicketStatus(ticket, TicketStatus.ASSIGNED, userId, userName);
        }

        ticket.setUpdatedBy(userId);
        ticket = ticketRepository.save(ticket);

        auditService.logAssignment(ticket.getId(), ticket.getTicketNumber(), oldAssignee, request.getAssigneeName(),
                userId, userName);

        // Add note if provided
        if (request.getNote() != null && !request.getNote().isEmpty()) {
            addCommentInternal(ticket, "Assignment note: " + request.getNote(), false, userId, userName, null);
        }

        eventPublisher.publishTicketAssigned(ticket);

        // Re-index and evict cache
        ticketIndexService.index(ticket);
        ticketCacheService.evictTicket(ticket.getId().toString(), ticket.getTicketNumber());

        return mapToResponse(ticket);
    }

    // ESCALATE TICKET
    public TicketResponse escalateTicket(UUID id, EscalateTicketRequest request, String userId, String userName) {
        Ticket ticket = findTicketById(id);
        log.info("Escalating ticket: {}", ticket.getTicketNumber());

        int newLevel = ticket.getEscalationLevel() + 1;
        String escalatedTo = request.getEscalateToUserName() != null ? request.getEscalateToUserName()
                : request.getEscalateToTeamName();

        ticket.setEscalationLevel(newLevel);
        ticket.setLastEscalatedAt(LocalDateTime.now());
        ticket.setEscalatedTo(escalatedTo);

        // Update assignment if specified
        if (request.getEscalateToUserId() != null) {
            ticket.setAssigneeId(request.getEscalateToUserId());
            ticket.setAssigneeName(request.getEscalateToUserName());
        }
        if (request.getEscalateToTeamId() != null) {
            ticket.setTeamId(request.getEscalateToTeamId());
            ticket.setTeamName(request.getEscalateToTeamName());
        }

        // Update priority if specified
        if (request.getNewPriority() != null) {
            TicketPriority newPriority = TicketPriority.valueOf(request.getNewPriority());
            ticket.setPriority(newPriority);
        }

        ticket.setUpdatedBy(userId);
        ticket = ticketRepository.save(ticket);

        auditService.log(ticket.getId(), ticket.getTicketNumber(), "ESCALATED", "escalationLevel",
                String.valueOf(newLevel - 1), String.valueOf(newLevel), userId, userName,
                "Reason: " + request.getReason());

        // Add escalation comment
        String commentContent = String.format("Ticket escalated to Level %d. Reason: %s", newLevel,
                request.getReason());
        addCommentInternal(ticket, commentContent, false, userId, userName, null);

        eventPublisher.publishTicketEscalated(ticket);

        ticketIndexService.index(ticket);
        ticketCacheService.evictTicket(ticket.getId().toString(), ticket.getTicketNumber());

        return mapToResponse(ticket);
    }

    // RESOLVE TICKET
    public TicketResponse resolveTicket(UUID id, String resolution, String resolutionCode, String userId,
            String userName) {
        Ticket ticket = findTicketById(id);
        log.info("Resolving ticket: {}", ticket.getTicketNumber());

        ticket.setResolution(resolution);
        ticket.setResolutionCode(resolutionCode);
        ticket.setResolvedAt(LocalDateTime.now());

        updateTicketStatus(ticket, TicketStatus.RESOLVED, userId, userName);

        ticket.setUpdatedBy(userId);
        ticket = ticketRepository.save(ticket);

        eventPublisher.publishTicketResolved(ticket);
        superOpsSyncService.pushStatusUpdate(ticket);

        ticketIndexService.index(ticket);
        ticketCacheService.evictTicket(ticket.getId().toString(), ticket.getTicketNumber());

        return mapToResponse(ticket);
    }

    // CLOSE TICKET
    public TicketResponse closeTicket(UUID id, String userId, String userName) {
        Ticket ticket = findTicketById(id);
        log.info("Closing ticket: {}", ticket.getTicketNumber());

        // Check if ticket was resolved before closing - flag as compliance violation if
        // not
        if (ticket.getResolvedAt() == null && ticket.getResolution() == null) {
            ticket.setComplianceViolation(true);
            ticket.setComplianceViolationReason("Ticket closed without resolution");
            ticket.setComplianceFiledAt(LocalDateTime.now());
            ticket.setComplianceFiledBy(userId);
            ticket.setComplianceFiledByName(userName);
            log.warn("Compliance violation: Ticket {} closed without resolution by {}", ticket.getTicketNumber(),
                    userName);

            auditService.log(ticket.getId(), ticket.getTicketNumber(), "COMPLIANCE_VIOLATION", "status",
                    ticket.getStatus().name(), "CLOSED", userId, userName,
                    "Ticket closed without resolution - compliance violation flagged");
        }

        // Check SLA breaches
        if (ticket.isSlaResponseBreached() || ticket.isSlaResolutionBreached()) {
            if (!ticket.isComplianceViolation()) {
                ticket.setComplianceViolation(true);
                ticket.setComplianceViolationReason("SLA breached - " +
                        (ticket.isSlaResponseBreached() ? "Response SLA breached. " : "") +
                        (ticket.isSlaResolutionBreached() ? "Resolution SLA breached." : ""));
                ticket.setComplianceFiledAt(LocalDateTime.now());
                ticket.setComplianceFiledBy("system");
                ticket.setComplianceFiledByName("System (Auto)");
            }
        }

        ticket.setClosedAt(LocalDateTime.now());
        updateTicketStatus(ticket, TicketStatus.CLOSED, userId, userName);

        ticket.setUpdatedBy(userId);
        ticket = ticketRepository.save(ticket);

        eventPublisher.publishTicketClosed(ticket);
        superOpsSyncService.pushStatusUpdate(ticket);

        ticketIndexService.index(ticket);
        ticketCacheService.evictTicket(ticket.getId().toString(), ticket.getTicketNumber());

        return mapToResponse(ticket);
    }

    // REOPEN TICKET
    public TicketResponse reopenTicket(UUID id, String userId, String userName) {
        Ticket ticket = findTicketById(id);
        log.info("Reopening ticket: {}", ticket.getTicketNumber());

        ticket.setClosedAt(null);
        ticket.setResolvedAt(null);
        updateTicketStatus(ticket, TicketStatus.UNASSIGNED, userId, userName);

        ticket.setUpdatedBy(userId);
        ticket = ticketRepository.save(ticket);

        eventPublisher.publishTicketUpdated(ticket);

        ticketIndexService.index(ticket);
        ticketCacheService.evictTicket(ticket.getId().toString(), ticket.getTicketNumber());

        return mapToResponse(ticket);
    }

    // DELETE TICKET
    public void deleteTicket(UUID id, String userId, String userName) {
        Ticket ticket = findTicketById(id);
        log.info("Deleting ticket: {} by user: {}", ticket.getTicketNumber(), userId);

        // Delete from SuperOps first (async); falls back to closing if plan doesn't
        // support hard delete
        superOpsSyncService.pushDeletion(ticket);

        ticketRepository.delete(ticket);

        // Remove from ES index and evict cache
        ticketIndexService.delete(ticket.getId().toString());
        ticketCacheService.evict();

        log.info("Ticket {} deleted successfully", ticket.getTicketNumber());
    }

    // LIST TICKETS
    @Transactional(readOnly = true)
    public Page<TicketResponse> getAllTickets(Pageable pageable) {
        return ticketRepository.findAll(pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getOpenTickets(Pageable pageable) {
        return ticketRepository.findAllOpenTickets(pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getTicketsByStatus(TicketStatus status, Pageable pageable) {
        return ticketRepository.findByStatus(status, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getTicketsByAssignee(String assigneeId, Pageable pageable) {
        return ticketRepository.findByAssigneeId(assigneeId, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getOpenTicketsByAssignee(String assigneeId, Pageable pageable) {
        return ticketRepository.findOpenTicketsByAssignee(assigneeId, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getTicketsByRequester(String requesterId, Pageable pageable) {
        return ticketRepository.findByRequesterId(requesterId, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getTicketsByTeam(String teamId, Pageable pageable) {
        return ticketRepository.findByTeamId(teamId, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getTicketsByClient(String superOpsClientId, Pageable pageable) {
        return ticketRepository.findBySuperOpsClientId(superOpsClientId, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getUnassignedTickets(Pageable pageable) {
        return ticketRepository.findUnassignedTickets(pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getOverdueTickets(Pageable pageable) {
        return ticketRepository.findOverdueTickets(LocalDateTime.now(), pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getSlaBreachedTickets(Pageable pageable) {
        return ticketRepository.findSlaBreachedTickets(pageable).map(this::mapToResponse);
    }

    // SEARCH TICKETS (Elasticsearch with PostgreSQL fallback)
    @Transactional(readOnly = true)
    public Page<TicketResponse> searchTickets(String query, Pageable pageable) {
        try {
            String sanitized = query.trim().toLowerCase();
            if (sanitized.isBlank()) return Page.empty(pageable);

            Page<TicketDocument> esPage = ticketSearchRepository.searchByQuery(sanitized, pageable);
            List<UUID> ids = esPage.getContent().stream()
                    .map(doc -> UUID.fromString(doc.getId()))
                    .toList();

            if (ids.isEmpty()) return Page.empty(pageable);

            Map<UUID, Ticket> ticketMap = ticketRepository.findAllById(ids).stream()
                    .collect(Collectors.toMap(Ticket::getId, t -> t));

            List<TicketResponse> ordered = ids.stream()
                    .map(ticketMap::get)
                    .filter(Objects::nonNull)
                    .map(this::mapToResponse)
                    .toList();

            return new org.springframework.data.domain.PageImpl<>(ordered, pageable, esPage.getTotalElements());
        } catch (Exception e) {
            log.warn("[ES] Ticket search failed, falling back to DB: {}", e.getMessage());
            return ticketRepository.searchFullText(query, pageable).map(this::mapToResponse);
        }
    }

    // STATISTICS
    @Transactional(readOnly = true)
    public TicketStatsResponse getStats() {
        LocalDateTime today = LocalDateTime.now().toLocalDate().atStartOfDay();
        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);

        long totalTickets = ticketRepository.count();
        long openTickets = ticketRepository.countOpenTickets();
        long closedTickets = ticketRepository.countClosedTickets();
        long newToday = ticketRepository.countCreatedSince(today);
        long resolvedToday = ticketRepository.countResolvedSince(today);
        long overdueTickets = ticketRepository.findOverdueTickets(LocalDateTime.now(), PageRequest.of(0, 1))
                .getTotalElements();
        long slaBreached = ticketRepository.countSlaBreachedSince(thirtyDaysAgo);

        // Averages
        Double avgResolution = ticketRepository.averageResolutionTimeHours(thirtyDaysAgo);
        Double avgResponse = ticketRepository.averageFirstResponseTimeHours(thirtyDaysAgo);

        // By status
        Map<String, Long> byStatus = ticketRepository.countByStatus().stream()
                .collect(Collectors.toMap(
                        arr -> ((TicketStatus) arr[0]).name(),
                        arr -> (Long) arr[1]));

        // By priority
        Map<String, Long> byPriority = ticketRepository.countOpenByPriority().stream()
                .collect(Collectors.toMap(
                        arr -> ((TicketPriority) arr[0]).name(),
                        arr -> (Long) arr[1]));

        // By category
        Map<String, Long> byCategory = ticketRepository.countByCategory(thirtyDaysAgo).stream()
                .collect(Collectors.toMap(
                        arr -> ((TicketCategory) arr[0]).name(),
                        arr -> (Long) arr[1]));

        // By team
        Map<String, Long> byTeam = ticketRepository.countByTeam().stream()
                .filter(arr -> arr[0] != null)
                .collect(Collectors.toMap(
                        arr -> (String) arr[1],
                        arr -> (Long) arr[2]));

        // Top assignees
        List<TicketStatsResponse.AssigneeStats> topAssignees = ticketRepository
                .countByAssignee(PageRequest.of(0, 10)).stream()
                .map(arr -> TicketStatsResponse.AssigneeStats.builder()
                        .assigneeId((String) arr[0])
                        .assigneeName((String) arr[1])
                        .totalTickets((Long) arr[2])
                        .build())
                .toList();

        // SLA compliance rate
        long totalWithSla = openTickets + closedTickets;
        double slaComplianceRate = totalWithSla > 0 ? ((double) (totalWithSla - slaBreached) / totalWithSla) * 100
                : 100;

        return TicketStatsResponse.builder()
                .totalTickets(totalTickets)
                .openTickets(openTickets)
                .closedTickets(closedTickets)
                .newTicketsToday(newToday)
                .resolvedToday(resolvedToday)
                .overdueTickets(overdueTickets)
                .slaBreachedTickets(slaBreached)
                .averageResolutionTimeHours(avgResolution != null ? avgResolution : 0)
                .averageFirstResponseTimeHours(avgResponse != null ? avgResponse : 0)
                .slaComplianceRate(Math.round(slaComplianceRate * 100.0) / 100.0)
                .ticketsByStatus(byStatus)
                .ticketsByPriority(byPriority)
                .ticketsByCategory(byCategory)
                .ticketsByTeam(byTeam)
                .topAssignees(topAssignees)
                .build();
    }

    // GRANULAR STATISTICS FOR INTERNAL CLIENTS
    @Transactional(readOnly = true)
    public Long getTotalTicketsCount() {
        return ticketRepository.count();
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getTicketsByStatusCount() {
        return ticketRepository.countByStatus().stream()
                .collect(Collectors.toMap(
                        arr -> ((TicketStatus) arr[0]).name(),
                        arr -> (Long) arr[1]));
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getTicketsByPriorityCount() {
        return ticketRepository.countOpenByPriority().stream()
                .collect(Collectors.toMap(
                        arr -> ((TicketPriority) arr[0]).name(),
                        arr -> (Long) arr[1]));
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getTicketsByCategoryCount() {
        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);
        return ticketRepository.countByCategory(thirtyDaysAgo).stream()
                .collect(Collectors.toMap(
                        arr -> ((TicketCategory) arr[0]).name(),
                        arr -> (Long) arr[1]));
    }

    @Transactional(readOnly = true)
    public Long getTicketsCreatedTodayCount() {
        LocalDateTime today = LocalDateTime.now().toLocalDate().atStartOfDay();
        return ticketRepository.countCreatedSince(today);
    }

    @Transactional(readOnly = true)
    public Long getTicketsResolvedThisWeek() {
        LocalDateTime weekStart = LocalDateTime.now().minusDays(7);
        return ticketRepository.countResolvedSince(weekStart);
    }

    // FILE COMPLIANCE VIOLATION
    public TicketResponse fileComplianceViolation(UUID ticketId, String reason, String violationType, String userId,
            String userName) {
        Ticket ticket = findTicketById(ticketId);
        log.info("Filing compliance violation for ticket: {} by user: {}", ticket.getTicketNumber(), userName);

        ticket.setComplianceViolation(true);
        ticket.setComplianceViolationReason(reason);
        ticket.setComplianceFiledAt(LocalDateTime.now());
        ticket.setComplianceFiledBy(userId);
        ticket.setComplianceFiledByName(userName);
        updateComplianceType(ticket, violationType);
        ticket.setUpdatedBy(userId);
        ticket = ticketRepository.save(ticket);

        auditService.log(ticket.getId(), ticket.getTicketNumber(), "COMPLIANCE_VIOLATION_FILED", "compliance",
                null, reason, userId, userName, "Compliance violation filed: " + reason);

        eventPublisher.publishTicketUpdated(ticket);

        return mapToResponse(ticket);
    }

    public Page<TicketResponse> getComplianceTickets(Pageable pageable, String filedBy) {
        if (filedBy == null || filedBy.isBlank()) {
            return ticketRepository.findByComplianceViolationTrue(pageable)
                    .map(this::mapToResponse);
        }
        return ticketRepository.findByComplianceViolationTrueAndComplianceFiledBy(filedBy, pageable)
                .map(this::mapToResponse);
    }

    public TicketResponse updateComplianceViolation(UUID ticketId, String reason, String violationType, String userId,
            String userName) {
        Ticket ticket = findTicketById(ticketId);
        if (!ticket.isComplianceViolation()) {
            ticket.setComplianceViolation(true);
            ticket.setComplianceFiledAt(LocalDateTime.now());
            ticket.setComplianceFiledBy(userId);
            ticket.setComplianceFiledByName(userName);
        }
        if (reason != null) {
            ticket.setComplianceViolationReason(reason);
        }
        updateComplianceType(ticket, violationType);
        ticket.setUpdatedBy(userId);
        ticket = ticketRepository.save(ticket);
        eventPublisher.publishTicketUpdated(ticket);
        return mapToResponse(ticket);
    }

    public TicketResponse clearComplianceViolation(UUID ticketId, String userId, String userName) {
        Ticket ticket = findTicketById(ticketId);
        ticket.setComplianceViolation(false);
        ticket.setComplianceViolationReason(null);
        ticket.setComplianceFiledAt(null);
        ticket.setComplianceFiledBy(null);
        ticket.setComplianceFiledByName(null);
        updateComplianceType(ticket, null);
        ticket.setUpdatedBy(userId);
        ticket = ticketRepository.save(ticket);
        auditService.log(ticket.getId(), ticket.getTicketNumber(), "COMPLIANCE_VIOLATION_CLEARED", "compliance",
                null, null, userId, userName, "Compliance violation cleared");
        eventPublisher.publishTicketUpdated(ticket);
        return mapToResponse(ticket);
    }

    private void updateComplianceType(Ticket ticket, String violationType) {
        Map<String, Object> customFields = deserializeCustomFields(ticket.getCustomFields());
        if (customFields == null) {
            customFields = new HashMap<>();
        }
        if (violationType == null || violationType.isBlank()) {
            customFields.remove("complianceType");
        } else {
            customFields.put("complianceType", violationType);
        }
        ticket.setCustomFields(serializeCustomFields(customFields));
    }

    private String getComplianceType(Ticket ticket) {
        Map<String, Object> customFields = deserializeCustomFields(ticket.getCustomFields());
        if (customFields == null) {
            return null;
        }
        Object value = customFields.get("complianceType");
        return value != null ? value.toString() : null;
    }

    // HELPER METHODS
    private Ticket findTicketById(UUID id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new TicketNotFoundException("Ticket not found: " + id));
    }

    private void updateTicketStatus(Ticket ticket, TicketStatus newStatus, String userId, String userName) {
        TicketStatus oldStatus = ticket.getStatus();
        ticket.setStatus(newStatus);

        auditService.logStatusChange(ticket.getId(), ticket.getTicketNumber(), oldStatus.name(), newStatus.name(),
                userId, userName);

        // Update timestamps based on status
        if (newStatus == TicketStatus.RESOLVED && ticket.getResolvedAt() == null) {
            ticket.setResolvedAt(LocalDateTime.now());
        } else if (newStatus == TicketStatus.CLOSED && ticket.getClosedAt() == null) {
            ticket.setClosedAt(LocalDateTime.now());
        }
    }

    private LocalDateTime calculateSlaDeadline(LocalDateTime from, int hours) {
        return from.plusHours(hours);
    }

    private void addCommentInternal(Ticket ticket, String content, boolean isPublic, String userId, String userName,
            String role) {
        TicketComment comment = TicketComment.builder()
                .content(content)
                .authorId(userId)
                .authorName(userName)
                .authorRole(role)
                .isPublic(isPublic)
                .build();

        ticket.addComment(comment);

        // Record first response time if this is the first response from an agent
        if (ticket.getFirstResponseAt() == null && !userId.equals(ticket.getRequesterId())) {
            ticket.setFirstResponseAt(LocalDateTime.now());
        }
    }

    private String serializeCustomFields(Map<String, Object> customFields) {
        if (customFields == null)
            return null;
        try {
            return objectMapper.writeValueAsString(customFields);
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize custom fields: {}", e.getMessage());
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> deserializeCustomFields(String json) {
        if (json == null || json.isEmpty())
            return new HashMap<>();
        try {
            return objectMapper.readValue(json, Map.class);
        } catch (JsonProcessingException e) {
            log.warn("Failed to deserialize custom fields: {}", e.getMessage());
            return new HashMap<>();
        }
    }

    private String calculateSlaStatus(Ticket ticket) {
        if (ticket.isSlaResponseBreached() || ticket.isSlaResolutionBreached()) {
            return "BREACHED";
        }

        LocalDateTime now = LocalDateTime.now();

        // Check resolution deadline
        if (ticket.getSlaResolutionDeadline() != null && ticket.getResolvedAt() == null) {
            long hoursRemaining = Duration.between(now, ticket.getSlaResolutionDeadline()).toHours();
            if (hoursRemaining <= 0)
                return "BREACHED";
            if (hoursRemaining <= 2)
                return "AT_RISK";
        }

        // Check response deadline
        if (ticket.getSlaResponseDeadline() != null && ticket.getFirstResponseAt() == null) {
            long hoursRemaining = Duration.between(now, ticket.getSlaResponseDeadline()).toHours();
            if (hoursRemaining <= 0)
                return "BREACHED";
            if (hoursRemaining <= 1)
                return "AT_RISK";
        }

        return "ON_TRACK";
    }

    private long calculateRemainingMinutes(LocalDateTime deadline) {
        if (deadline == null)
            return -1;
        long minutes = Duration.between(LocalDateTime.now(), deadline).toMinutes();
        return Math.max(0, minutes);
    }

    // MAPPING METHODS
    private TicketResponse mapToResponse(Ticket ticket) {
        long commentCount = commentRepository.countByTicketId(ticket.getId());
        long publicCommentCount = commentRepository.countPublicByTicketId(ticket.getId());
        long attachmentCount = attachmentRepository.countByTicketId(ticket.getId());

        long ageInHours = ticket.getCreatedAt() != null
                ? Duration.between(ticket.getCreatedAt(), LocalDateTime.now()).toHours()
                : 0;
        boolean isOverdue = ticket.getSlaResolutionDeadline() != null &&
                LocalDateTime.now().isAfter(ticket.getSlaResolutionDeadline()) &&
                ticket.getResolvedAt() == null;

        return TicketResponse.builder()
                .id(ticket.getId())
                .ticketNumber(ticket.getTicketNumber())
                .subject(ticket.getSubject())
                .description(ticket.getDescription())
                .status(ticket.getStatus())
                .statusDisplayName(ticket.getStatus() != null ? ticket.getStatus().getDisplayName() : "Unknown")
                .priority(ticket.getPriority())
                .priorityDisplayName(ticket.getPriority() != null ? ticket.getPriority().getDisplayName() : "Unknown")
                .category(ticket.getCategory())
                .categoryDisplayName(ticket.getCategory() != null ? ticket.getCategory().getDisplayName() : "Unknown")
                .source(ticket.getSource())
                .sourceDisplayName(ticket.getSource() != null ? ticket.getSource().getDisplayName() : "Unknown")
                // Requester
                .requesterId(ticket.getRequesterId())
                .requesterName(ticket.getRequesterName())
                .requesterEmail(ticket.getRequesterEmail())
                .requesterDepartment(ticket.getRequesterDepartment())
                .requesterLocation(ticket.getRequesterLocation())
                // Assignment
                .assigneeId(ticket.getAssigneeId())
                .assigneeName(ticket.getAssigneeName())
                .assigneeEmail(ticket.getAssigneeEmail())
                .teamId(ticket.getTeamId())
                .teamName(ticket.getTeamName())
                .isAssigned(ticket.getAssigneeId() != null)
                // SLA
                .slaResponseDeadline(ticket.getSlaResponseDeadline())
                .slaResolutionDeadline(ticket.getSlaResolutionDeadline())
                .slaResponseBreached(ticket.isSlaResponseBreached())
                .slaResolutionBreached(ticket.isSlaResolutionBreached())
                .slaStatus(calculateSlaStatus(ticket))
                .slaResponseRemainingMinutes(calculateRemainingMinutes(ticket.getSlaResponseDeadline()))
                .slaResolutionRemainingMinutes(calculateRemainingMinutes(ticket.getSlaResolutionDeadline()))
                // Timestamps
                .createdAt(ticket.getCreatedAt())
                .updatedAt(ticket.getUpdatedAt())
                .firstResponseAt(ticket.getFirstResponseAt())
                .resolvedAt(ticket.getResolvedAt())
                .closedAt(ticket.getClosedAt())
                // Resolution
                .resolution(ticket.getResolution())
                .resolutionCode(ticket.getResolutionCode())
                .rootCause(ticket.getRootCause())
                // Related
                .assetId(ticket.getAssetId())
                .assetName(ticket.getAssetName())
                .relatedTicketId(ticket.getRelatedTicketId())
                .parentTicketId(ticket.getParentTicketId())
                // Escalation
                .escalationLevel(ticket.getEscalationLevel())
                .lastEscalatedAt(ticket.getLastEscalatedAt())
                .escalatedTo(ticket.getEscalatedTo())
                // Tags & Custom
                .tags(ticket.getTags())
                .customFields(deserializeCustomFields(ticket.getCustomFields()))
                // Counts
                .commentCount((int) commentCount)
                .publicCommentCount((int) publicCommentCount)
                .attachmentCount((int) attachmentCount)
                // Compliance
                .complianceViolation(ticket.isComplianceViolation())
                .complianceViolationReason(ticket.getComplianceViolationReason())
                .complianceViolationType(getComplianceType(ticket))
                .complianceFiledAt(ticket.getComplianceFiledAt())
                .complianceFiledBy(ticket.getComplianceFiledBy())
                .complianceFiledByName(ticket.getComplianceFiledByName())
                // Satisfaction
                .satisfactionRating(ticket.getSatisfactionRating())
                .satisfactionComment(ticket.getSatisfactionComment())
                // Computed
                .ageInHours(ageInHours)
                .isOverdue(isOverdue)
                .isOpen(ticket.isOpen())
                // SuperOps
                .superOpsClientId(ticket.getSuperOpsClientId())
                .superOpsClientName(ticket.getSuperOpsClientName())
                .superOpsTicketId(ticket.getSuperOpsTicketId())
                .superOpsDisplayId(ticket.getSuperOpsDisplayId())
                .superOpsTechnicianId(ticket.getSuperOpsTechnicianId())
                .superOpsTechnicianName(ticket.getSuperOpsTechnicianName())
                .superOpsTicketType(ticket.getSuperOpsTicketType())
                .superOpsSiteName(ticket.getSuperOpsSiteName())
                .superOpsSlaName(ticket.getSuperOpsSlaName())
                .superOpsFirstResponseDue(ticket.getSuperOpsFirstResponseDue())
                .superOpsFirstResponseTime(ticket.getSuperOpsFirstResponseTime())
                .superOpsFirstResponseViolated(ticket.getSuperOpsFirstResponseViolated())
                .superOpsResolutionDue(ticket.getSuperOpsResolutionDue())
                .superOpsResolutionTime(ticket.getSuperOpsResolutionTime())
                .superOpsResolutionViolated(ticket.getSuperOpsResolutionViolated())
                .build();
    }

    private TicketDetailResponse mapToDetailResponse(Ticket ticket) {
        TicketResponse base = mapToResponse(ticket);

        // Get comments
        List<CommentResponse> comments = ticket.getComments().stream()
                .map(this::mapCommentToResponse)
                .toList();

        // Get attachments
        List<AttachmentResponse> attachments = ticket.getAttachments().stream()
                .map(this::mapAttachmentToResponse)
                .toList();

        // Get history
        List<HistoryResponse> history = auditService.getTicketHistory(ticket.getId());

        return TicketDetailResponse.builder()
                .id(base.getId())
                .ticketNumber(base.getTicketNumber())
                .subject(base.getSubject())
                .description(base.getDescription())
                .status(base.getStatus())
                .statusDisplayName(base.getStatusDisplayName())
                .priority(base.getPriority())
                .priorityDisplayName(base.getPriorityDisplayName())
                .category(base.getCategory())
                .categoryDisplayName(base.getCategoryDisplayName())
                .source(base.getSource())
                .sourceDisplayName(base.getSourceDisplayName())
                .requesterId(base.getRequesterId())
                .requesterName(base.getRequesterName())
                .requesterEmail(base.getRequesterEmail())
                .requesterDepartment(base.getRequesterDepartment())
                .requesterLocation(base.getRequesterLocation())
                .assigneeId(base.getAssigneeId())
                .assigneeName(base.getAssigneeName())
                .assigneeEmail(base.getAssigneeEmail())
                .teamId(base.getTeamId())
                .teamName(base.getTeamName())
                .isAssigned(base.isAssigned())
                .slaResponseDeadline(base.getSlaResponseDeadline())
                .slaResolutionDeadline(base.getSlaResolutionDeadline())
                .slaResponseBreached(base.isSlaResponseBreached())
                .slaResolutionBreached(base.isSlaResolutionBreached())
                .slaStatus(base.getSlaStatus())
                .slaResponseRemainingMinutes(base.getSlaResponseRemainingMinutes())
                .slaResolutionRemainingMinutes(base.getSlaResolutionRemainingMinutes())
                .createdAt(base.getCreatedAt())
                .updatedAt(base.getUpdatedAt())
                .firstResponseAt(base.getFirstResponseAt())
                .resolvedAt(base.getResolvedAt())
                .closedAt(base.getClosedAt())
                .resolution(base.getResolution())
                .resolutionCode(base.getResolutionCode())
                .rootCause(base.getRootCause())
                .assetId(base.getAssetId())
                .assetName(base.getAssetName())
                .relatedTicketId(base.getRelatedTicketId())
                .parentTicketId(base.getParentTicketId())
                .escalationLevel(base.getEscalationLevel())
                .lastEscalatedAt(base.getLastEscalatedAt())
                .escalatedTo(base.getEscalatedTo())
                .tags(base.getTags())
                .customFields(base.getCustomFields())
                .commentCount(base.getCommentCount())
                .publicCommentCount(base.getPublicCommentCount())
                .attachmentCount(base.getAttachmentCount())
                .ageInHours(base.getAgeInHours())
                .isOverdue(base.isOverdue())
                .isOpen(base.isOpen())
                // SuperOps
                .superOpsClientId(base.getSuperOpsClientId())
                .superOpsClientName(base.getSuperOpsClientName())
                .superOpsTicketId(base.getSuperOpsTicketId())
                .superOpsDisplayId(base.getSuperOpsDisplayId())
                .superOpsTechnicianId(base.getSuperOpsTechnicianId())
                .superOpsTechnicianName(base.getSuperOpsTechnicianName())
                .superOpsTicketType(base.getSuperOpsTicketType())
                .superOpsSiteName(base.getSuperOpsSiteName())
                .superOpsSlaName(base.getSuperOpsSlaName())
                .superOpsFirstResponseDue(base.getSuperOpsFirstResponseDue())
                .superOpsFirstResponseTime(base.getSuperOpsFirstResponseTime())
                .superOpsFirstResponseViolated(base.getSuperOpsFirstResponseViolated())
                .superOpsResolutionDue(base.getSuperOpsResolutionDue())
                .superOpsResolutionTime(base.getSuperOpsResolutionTime())
                .superOpsResolutionViolated(base.getSuperOpsResolutionViolated())
                // Detail specific
                .comments(comments)
                .attachments(attachments)
                .history(history)
                .build();
    }

    private CommentResponse mapCommentToResponse(TicketComment comment) {
        return CommentResponse.builder()
                .id(comment.getId())
                .content(comment.getContent())
                .authorId(comment.getAuthorId())
                .authorName(comment.getAuthorName())
                .authorEmail(comment.getAuthorEmail())
                .authorRole(comment.getAuthorRole())
                .isPublic(comment.isPublic())
                .createdAt(comment.getCreatedAt())
                .editedAt(comment.getEditedAt())
                .parentId(comment.getParentId())
                .reactions(comment.getReactions())
                .build();
    }

    private AttachmentResponse mapAttachmentToResponse(TicketAttachment attachment) {
        return AttachmentResponse.builder()
                .id(attachment.getId())
                .fileName(attachment.getFileName())
                .originalFileName(attachment.getOriginalFileName())
                .contentType(attachment.getContentType())
                .fileSize(attachment.getFileSize())
                .fileSizeFormatted(formatFileSize(attachment.getFileSize()))
                .downloadUrl("/ticketservice/attachments/" + attachment.getId() + "/download")
                .uploadedById(attachment.getUploadedById())
                .uploadedByName(attachment.getUploadedByName())
                .uploadedAt(attachment.getUploadedAt())
                .build();
    }

    private String formatFileSize(long bytes) {
        if (bytes < 1024)
            return bytes + " B";
        if (bytes < 1024 * 1024)
            return String.format("%.1f KB", bytes / 1024.0);
        if (bytes < 1024 * 1024 * 1024)
            return String.format("%.1f MB", bytes / (1024.0 * 1024));
        return String.format("%.1f GB", bytes / (1024.0 * 1024 * 1024));
    }

}
