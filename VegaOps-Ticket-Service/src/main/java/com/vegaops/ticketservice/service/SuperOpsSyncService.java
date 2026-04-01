package com.vegaops.ticketservice.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.ticketservice.entity.SuperOpsClientCache;
import com.vegaops.ticketservice.entity.SuperOpsCompanyMapping;
import com.vegaops.ticketservice.entity.SuperOpsRequesterCache;
import com.vegaops.ticketservice.entity.SuperOpsSyncOutbox;
import com.vegaops.ticketservice.entity.SuperOpsSyncOutbox.Operation;
import com.vegaops.ticketservice.entity.SuperOpsTechnicianCache;
import com.vegaops.ticketservice.entity.SuperOpsUserMapping;
import com.vegaops.ticketservice.entity.Ticket;
import com.vegaops.ticketservice.entity.enums.TicketCategory;
import com.vegaops.ticketservice.entity.enums.TicketPriority;
import com.vegaops.ticketservice.entity.enums.TicketSource;
import com.vegaops.ticketservice.entity.enums.TicketStatus;
import com.vegaops.ticketservice.event.TicketEventPublisher;
import com.vegaops.ticketservice.integration.superops.SuperOpsTicketClient;
import com.vegaops.ticketservice.integration.superops.dto.SuperOpsTicket;
import com.vegaops.ticketservice.repository.SuperOpsClientCacheRepository;
import com.vegaops.ticketservice.repository.SuperOpsCompanyMappingRepository;
import com.vegaops.ticketservice.repository.SuperOpsRequesterCacheRepository;
import com.vegaops.ticketservice.repository.SuperOpsSyncOutboxRepository;
import com.vegaops.ticketservice.repository.SuperOpsTechnicianCacheRepository;
import com.vegaops.ticketservice.repository.SuperOpsUserMappingRepository;
import com.vegaops.ticketservice.repository.TicketRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import io.netty.resolver.DefaultAddressResolverGroup;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.netty.http.client.HttpClient;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicReference;
import java.util.stream.Collectors;

/**
 * Bidirectional ticket sync between VegaOps and SuperOps.
 *
 * PUSH (VegaOps → SuperOps):
 * pushNewTicket — called async after ticket created
 * pushStatusUpdate — called async after status change
 * pushFieldUpdate — called async after subject/priority change
 * pushDeletion — called async before ticket deleted
 * pushComment — called async after comment added
 *
 * PULL (SuperOps → VegaOps):
 * pullAndSync — scheduled every 20s, incremental (updatedTime filter)
 * handleWebhookEvent — real-time, called by webhook endpoint on every SuperOps
 * event
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class SuperOpsSyncService {

    private final SuperOpsTicketClient superOpsClient;
    private final TicketRepository ticketRepository;
    private final SuperOpsCompanyMappingRepository companyMappingRepository;
    private final SuperOpsClientCacheRepository clientCacheRepository;
    private final SuperOpsRequesterCacheRepository requesterCacheRepository;
    private final SuperOpsTechnicianCacheRepository technicianCacheRepository;
    private final SuperOpsSyncOutboxRepository outboxRepository;
    private final SuperOpsUserMappingRepository userMappingRepository;
    private final TicketEventPublisher eventPublisher;
    private final ObjectMapper objectMapper;

    @Value("${services.identity-url:http://vegaops-identity-service:8081}")
    private String identityServiceUrl;

    /**
     * Creates a WebClient that uses the JVM's InetAddress resolver instead of
     * Netty's own DNS client. This is required for Docker inter-container name
     * resolution (e.g. "identity-service") because Netty's DNS bypasses
     * /etc/resolv.conf and fails to find Docker's internal hostnames.
     */
    private WebClient buildIdentityClient() {
        HttpClient httpClient = HttpClient.create()
                .resolver(DefaultAddressResolverGroup.INSTANCE);
        return WebClient.builder()
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .baseUrl(identityServiceUrl)
                .build();
    }

    /**
     * Tracks when the last successful pull completed — used for incremental change
     * detection.
     * Initialised to far past so ALL existing SuperOps tickets are imported on
     * first run.
     */
    private final AtomicReference<LocalDateTime> lastSyncTime = new AtomicReference<>(
            LocalDateTime.now().minusYears(2));

    // ─── PUSH: VegaOps → SuperOps (via Transactional Outbox) ─────────────────
    //
    // Every push writes to the outbox in the SAME transaction as the ticket save.
    // OutboxProcessor picks up PENDING entries every 5s and retries with
    // exponential backoff — no push is ever silently lost.

    public void pushNewTicket(Ticket ticket) {
        if (!superOpsClient.isEnabled())
            return;

        ticket.setSuperOpsSyncStatus("PENDING_PUSH");
        ticketRepository.save(ticket);

        enqueue(ticket, Operation.CREATE, Map.of(
                "subject", orEmpty(ticket.getSubject()),
                "priority", ticket.getPriority() != null ? ticket.getPriority().name() : "MEDIUM",
                "superOpsClientId", orEmpty(ticket.getSuperOpsClientId()),
                "superOpsRequesterId", orEmpty(ticket.getSuperOpsRequesterId()),
                "superOpsTechnicianId", orEmpty(ticket.getSuperOpsTechnicianId()),
                "requesterEmail", orEmpty(ticket.getRequesterEmail()),
                "requesterName", orEmpty(ticket.getRequesterName())));
        log.info("[SuperOps] Outbox: queued CREATE for ticket {}", ticket.getTicketNumber());
    }

    public void pushStatusUpdate(Ticket ticket) {
        if (!superOpsClient.isEnabled())
            return;
        if (ticket.getSuperOpsTicketId() == null)
            return;

        enqueue(ticket, Operation.UPDATE_STATUS, Map.of(
                "superOpsTicketId", ticket.getSuperOpsTicketId(),
                "status", ticket.getStatus().name(),
                "resolution", orEmpty(ticket.getResolution())));
        log.info("[SuperOps] Outbox: queued UPDATE_STATUS for ticket {}", ticket.getTicketNumber());
    }

    public void pushFieldUpdate(Ticket ticket) {
        if (!superOpsClient.isEnabled())
            return;
        if (ticket.getSuperOpsTicketId() == null)
            return;

        enqueue(ticket, Operation.UPDATE_FIELDS, Map.of(
                "superOpsTicketId", ticket.getSuperOpsTicketId(),
                "subject", orEmpty(ticket.getSubject()),
                "priority", ticket.getPriority() != null ? ticket.getPriority().name() : "MEDIUM"));
        log.info("[SuperOps] Outbox: queued UPDATE_FIELDS for ticket {}", ticket.getTicketNumber());
    }

    public void pushDeletion(Ticket ticket) {
        if (!superOpsClient.isEnabled())
            return;
        if (ticket.getSuperOpsTicketId() == null)
            return;

        enqueue(ticket, Operation.DELETE, Map.of(
                "superOpsTicketId", ticket.getSuperOpsTicketId()));
        log.info("[SuperOps] Outbox: queued DELETE for ticket {}", ticket.getTicketNumber());
    }

    public void pushComment(Ticket ticket, String commentContent, boolean isPublic) {
        if (!superOpsClient.isEnabled())
            return;
        if (ticket.getSuperOpsTicketId() == null)
            return;

        enqueue(ticket, Operation.COMMENT, Map.of(
                "superOpsTicketId", ticket.getSuperOpsTicketId(),
                "content", orEmpty(commentContent),
                "isPublic", isPublic));
    }

    private void enqueue(Ticket ticket, Operation operation, Map<String, Object> payload) {
        try {
            String json = objectMapper.writeValueAsString(payload);
            outboxRepository.save(SuperOpsSyncOutbox.builder()
                    .ticketId(ticket.getId())
                    .ticketNumber(ticket.getTicketNumber())
                    .operation(operation)
                    .payload(json)
                    .build());
        } catch (Exception e) {
            log.error("[SuperOps] Failed to enqueue {} for ticket {}: {}", operation, ticket.getTicketNumber(),
                    e.getMessage());
        }
    }

    private String orEmpty(String s) {
        return s != null ? s : "";
    }

    // ─── PULL: SuperOps → VegaOps ────────────────────────────────────────────

    /**
     * Incremental pull sync — runs every 20 seconds.
     * Fetches all SuperOps tickets but ONLY processes ones whose updatedTime
     * is newer than lastSyncTime — usually 0-2 tickets per cycle, very fast.
     */
    @Transactional
    public void pullAndSync() {
        if (!superOpsClient.isEnabled())
            return;

        LocalDateTime syncStart = LocalDateTime.now();
        LocalDateTime cutoff = lastSyncTime.get();

        List<SuperOpsTicket> allTickets = superOpsClient.getAllTickets();

        // Filter to only tickets changed since last sync (incremental)
        List<SuperOpsTicket> changed = allTickets.stream()
                .filter(t -> isUpdatedAfter(t, cutoff))
                .collect(Collectors.toList());

        if (changed.isEmpty()) {
            lastSyncTime.set(syncStart);
            return; // nothing to do — no log spam
        }

        log.info("[SuperOps] Incremental sync: {} changed ticket(s) since {} (total fetched: {})",
                changed.size(), cutoff, allTickets.size());

        int created = 0, updated = 0;

        for (SuperOpsTicket soTicket : changed) {
            try {
                Optional<Ticket> existing = ticketRepository.findBySuperOpsTicketId(soTicket.getTicketId());
                if (existing.isPresent()) {
                    // Always sync status/fields for linked tickets
                    if (syncExistingTicket(existing.get(), soTicket))
                        updated++;
                } else {
                    // Import any SuperOps ticket not yet in VegaOps
                    importFromSuperOps(soTicket);
                    created++;
                }
            } catch (Exception e) {
                log.error("[SuperOps] Error processing ticket {}: {}", soTicket.getTicketId(), e.getMessage());
            }
        }

        lastSyncTime.set(syncStart);
        log.info("[SuperOps] Incremental sync done — {} created, {} updated", created, updated);
    }

    /**
     * Real-time listener — called immediately when SuperOps fires a webhook event.
     * Payload is the raw JSON body from SuperOps (flexible key extraction).
     */
    @Transactional
    public void handleWebhookEvent(Map<String, Object> payload) {
        if (!superOpsClient.isEnabled())
            return;

        // If this is a client/company event, refresh the companies in Identity-Service
        String eventType = String.valueOf(payload.getOrDefault("eventType",
                payload.getOrDefault("event", "")));
        if (eventType.toLowerCase().contains("client") || eventType.toLowerCase().contains("account")) {
            log.info("[SuperOps] Webhook client event ({}), triggering company sync", eventType);
            CompletableFuture.runAsync(() -> {
                try { syncCompaniesFromPortal(); } catch (Exception e) {
                    log.warn("[SuperOps] Webhook-triggered company sync failed: {}", e.getMessage());
                }
            });
            return;
        }

        String ticketId = extractTicketId(payload);
        if (ticketId == null || ticketId.isBlank()) {
            log.warn("[SuperOps] Webhook received but could not extract ticketId. Payload keys: {}", payload.keySet());
            return;
        }

        log.info("[SuperOps] Webhook event received for ticketId={}", ticketId);

        // Fetch latest state from SuperOps so we always have accurate data
        superOpsClient.getTicket(ticketId).ifPresentOrElse(
                soTicket -> {
                    Optional<Ticket> existing = ticketRepository.findBySuperOpsTicketId(ticketId);
                    if (existing.isPresent()) {
                        boolean changed = syncExistingTicket(existing.get(), soTicket);
                        log.info("[SuperOps] Webhook: ticket {} — {}", ticketId, changed ? "updated" : "no changes");
                    } else {
                        importFromSuperOps(soTicket);
                        log.info("[SuperOps] Webhook: imported new ticket {}", ticketId);
                    }
                },
                () -> log.warn("[SuperOps] Webhook: could not fetch ticket {} from SuperOps", ticketId));
    }

    // ─── SHARED SYNC LOGIC ────────────────────────────────────────────────────

    /**
     * Reconcile an existing VegaOps ticket with the latest SuperOps state.
     * Returns true if any field was changed and saved.
     */
    private boolean syncExistingTicket(Ticket ticket, SuperOpsTicket soTicket) {
        boolean changed = false;

        // ── Status (only update when VegaOps status is not terminal) ────────
        TicketStatus mappedStatus = mapSuperOpsStatusToVegaOps(soTicket.getStatus());
        if (mappedStatus != null && mappedStatus != ticket.getStatus() && !ticket.getStatus().isTerminal()) {
            ticket.setStatus(mappedStatus);
            if (soTicket.getResolutionCode() != null && !soTicket.getResolutionCode().isBlank()) {
                ticket.setResolutionCode(soTicket.getResolutionCode());
            }
            log.info("[SuperOps] Synced status → {} for {}", mappedStatus, ticket.getTicketNumber());
            changed = true;
        }

        // ── Priority ─────────────────────────────────────────────────────────
        TicketPriority mappedPriority = mapSuperOpsPriorityToVegaOps(soTicket.getPriority());
        if (mappedPriority != null && mappedPriority != ticket.getPriority()) {
            ticket.setPriority(mappedPriority);
            log.info("[SuperOps] Synced priority for {}", ticket.getTicketNumber());
            changed = true;
        }

        // ── Subject ──────────────────────────────────────────────────────────
        if (soTicket.getSubject() != null && !soTicket.getSubject().isBlank()
                && !soTicket.getSubject().equals(ticket.getSubject())) {
            ticket.setSubject(soTicket.getSubject());
            log.info("[SuperOps] Synced subject for {}", ticket.getTicketNumber());
            changed = true;
        }

        // ── Description / body (notes field from SuperOps) ───────────────────
        String soNotes = soTicket.getNotes();
        if (soNotes != null && !soNotes.isBlank()) {
            // Only overwrite if the local description was empty/same as subject
            // (i.e. set by the importer) or if SuperOps explicitly changed it.
            boolean localDescEmpty = ticket.getDescription() == null
                    || ticket.getDescription().isBlank()
                    || ticket.getDescription().equals(ticket.getSubject());
            if (localDescEmpty || !soNotes.equals(ticket.getDescription())) {
                ticket.setDescription(soNotes);
                log.info("[SuperOps] Synced description for {}", ticket.getTicketNumber());
                changed = true;
            }
        }

        // ── Technician assignment (fill-in only — don't overwrite a local assignment)
        // ──
        if (ticket.getAssigneeEmail() == null && soTicket.getTechnicianEmail() != null) {
            ticket.setAssigneeEmail(soTicket.getTechnicianEmail());
            ticket.setAssigneeName(soTicket.getTechnicianName());
            changed = true;
        }

        // ── Ensure displayId is stored ───────────────────────────────────────
        if (soTicket.getDisplayId() != null && !soTicket.getDisplayId().isBlank()
                && !soTicket.getDisplayId().equals(ticket.getSuperOpsDisplayId())) {
            ticket.setSuperOpsDisplayId(soTicket.getDisplayId());
            changed = true;
        }

        // ── Fill-in clientId / clientName ──────────────────────────────────
        if (ticket.getSuperOpsClientId() == null && soTicket.getClientId() != null) {
            ticket.setSuperOpsClientId(soTicket.getClientId());
            changed = true;
        }
        if (soTicket.getClientName() != null && !soTicket.getClientName().isBlank()
                && !soTicket.getClientName().equals(ticket.getSuperOpsClientName())) {
            ticket.setSuperOpsClientName(soTicket.getClientName());
            changed = true;
        }

        // ── Ticket type (INCIDENT / SERVICE_REQUEST) ─────────────────────────
        if (soTicket.getTicketType() != null && !soTicket.getTicketType().isBlank()
                && !soTicket.getTicketType().equals(ticket.getSuperOpsTicketType())) {
            ticket.setSuperOpsTicketType(soTicket.getTicketType());
            changed = true;
        }

        // ── Site / location ──────────────────────────────────────────────────
        if (soTicket.getSiteName() != null && !soTicket.getSiteName().isBlank()
                && !soTicket.getSiteName().equals(ticket.getSuperOpsSiteName())) {
            ticket.setSuperOpsSiteName(soTicket.getSiteName());
            changed = true;
        }

        // ── Technician name + ID ────────────────────────────────────────────
        if (soTicket.getTechnicianName() != null && !soTicket.getTechnicianName().isBlank()
                && !soTicket.getTechnicianName().equals(ticket.getSuperOpsTechnicianName())) {
            ticket.setSuperOpsTechnicianName(soTicket.getTechnicianName());
            changed = true;
        }
        if (soTicket.getTechnicianId() != null && !soTicket.getTechnicianId().isBlank()
                && !soTicket.getTechnicianId().equals(ticket.getSuperOpsTechnicianId())) {
            ticket.setSuperOpsTechnicianId(soTicket.getTechnicianId());
            changed = true;
        }

        // ── SLA fields ─────────────────────────────────────────────────────
        if (soTicket.getSlaName() != null && !soTicket.getSlaName().isBlank()
                && !soTicket.getSlaName().equals(ticket.getSuperOpsSlaName())) {
            ticket.setSuperOpsSlaName(soTicket.getSlaName());
            changed = true;
        }
        if (soTicket.getFirstResponseDueTime() != null
                && !soTicket.getFirstResponseDueTime().equals(ticket.getSuperOpsFirstResponseDue())) {
            ticket.setSuperOpsFirstResponseDue(soTicket.getFirstResponseDueTime());
            changed = true;
        }
        if (soTicket.getFirstResponseTime() != null
                && !soTicket.getFirstResponseTime().equals(ticket.getSuperOpsFirstResponseTime())) {
            ticket.setSuperOpsFirstResponseTime(soTicket.getFirstResponseTime());
            changed = true;
        }
        if (soTicket.getFirstResponseViolated() != null
                && !soTicket.getFirstResponseViolated().equals(ticket.getSuperOpsFirstResponseViolated())) {
            ticket.setSuperOpsFirstResponseViolated(soTicket.getFirstResponseViolated());
            changed = true;
        }
        if (soTicket.getResolutionDueTime() != null
                && !soTicket.getResolutionDueTime().equals(ticket.getSuperOpsResolutionDue())) {
            ticket.setSuperOpsResolutionDue(soTicket.getResolutionDueTime());
            changed = true;
        }
        if (soTicket.getResolutionTime() != null
                && !soTicket.getResolutionTime().equals(ticket.getSuperOpsResolutionTime())) {
            ticket.setSuperOpsResolutionTime(soTicket.getResolutionTime());
            changed = true;
        }
        if (soTicket.getResolutionViolated() != null
                && !soTicket.getResolutionViolated().equals(ticket.getSuperOpsResolutionViolated())) {
            ticket.setSuperOpsResolutionViolated(soTicket.getResolutionViolated());
            changed = true;
        }

        if (changed) {
            ticket.setUpdatedBy("superops-sync");
            ticketRepository.save(ticket);
            eventPublisher.publishTicketUpdated(ticket); // push to Kafka → WebSocket → frontend
        }

        return changed;
    }

    // ─── IMPORT ───────────────────────────────────────────────────────────────

    private void importFromSuperOps(SuperOpsTicket soTicket) {
        if (soTicket.getSubject() == null || soTicket.getSubject().isBlank())
            return;

        // Use notes as description when available; fall back to subject as a
        // placeholder
        String description = (soTicket.getNotes() != null && !soTicket.getNotes().isBlank())
                ? soTicket.getNotes()
                : soTicket.getSubject();

        Ticket ticket = Ticket.builder()
                .ticketNumber(generateImportedTicketNumber(soTicket))
                .subject(soTicket.getSubject())
                .description(description)
                .status(mapSuperOpsStatusToVegaOps(soTicket.getStatus()))
                .priority(mapSuperOpsPriorityToVegaOps(soTicket.getPriority()))
                .category(mapSuperOpsCategoryToVegaOps(soTicket.getCategory()))
                .source(TicketSource.API)
                .requesterEmail(soTicket.getRequesterEmail())
                .requesterName(soTicket.getRequesterName() != null ? soTicket.getRequesterName() : "SuperOps User")
                .requesterId("superops-" + soTicket.getTicketId())
                .assigneeEmail(soTicket.getTechnicianEmail())
                .assigneeName(soTicket.getTechnicianName())
                .superOpsTicketId(soTicket.getTicketId())
                .superOpsDisplayId(soTicket.getDisplayId())
                .superOpsClientId(soTicket.getClientId())
                .superOpsClientName(soTicket.getClientName())
                .superOpsTicketType(soTicket.getTicketType())
                .superOpsSiteName(soTicket.getSiteName())
                .superOpsTechnicianId(soTicket.getTechnicianId())
                .superOpsTechnicianName(soTicket.getTechnicianName())
                .superOpsSlaName(soTicket.getSlaName())
                .superOpsFirstResponseDue(soTicket.getFirstResponseDueTime())
                .superOpsFirstResponseTime(soTicket.getFirstResponseTime())
                .superOpsFirstResponseViolated(soTicket.getFirstResponseViolated())
                .superOpsResolutionDue(soTicket.getResolutionDueTime())
                .superOpsResolutionTime(soTicket.getResolutionTime())
                .superOpsResolutionViolated(soTicket.getResolutionViolated())
                .resolutionCode(soTicket.getResolutionCode())
                .createdBy("superops-sync")
                .build();

        ticketRepository.save(ticket);
        log.info("[SuperOps] Imported ticket from SuperOps: {} ({}) → {}",
                soTicket.getDisplayId(), soTicket.getTicketId(), ticket.getTicketNumber());
        eventPublisher.publishTicketCreated(ticket); // push to Kafka → WebSocket → frontend
    }

    // ─── WEBHOOK PAYLOAD EXTRACTION ───────────────────────────────────────────

    /**
     * Extracts ticketId from a SuperOps webhook payload.
     * Tries common key locations used by SuperOps webhook payloads.
     */
    @SuppressWarnings("unchecked")
    private String extractTicketId(Map<String, Object> payload) {
        if (payload == null)
            return null;

        // Direct top-level ticketId
        if (payload.containsKey("ticketId"))
            return payload.get("ticketId").toString();

        // Nested under "ticket" object
        Object ticketObj = payload.get("ticket");
        if (ticketObj instanceof Map) {
            Map<String, Object> ticket = (Map<String, Object>) ticketObj;
            if (ticket.containsKey("ticketId"))
                return ticket.get("ticketId").toString();
            if (ticket.containsKey("id"))
                return ticket.get("id").toString();
        }

        // Nested under "data" object
        Object dataObj = payload.get("data");
        if (dataObj instanceof Map) {
            Map<String, Object> data = (Map<String, Object>) dataObj;
            if (data.containsKey("ticketId"))
                return data.get("ticketId").toString();
            Object nested = data.get("ticket");
            if (nested instanceof Map) {
                Map<String, Object> t = (Map<String, Object>) nested;
                if (t.containsKey("ticketId"))
                    return t.get("ticketId").toString();
            }
        }

        return null;
    }

    // ─── CLIENTS & REQUESTERS CACHE SYNC ─────────────────────────────────────

    /**
     * Pulls all clients (companies) and their requesters (users) from SuperOps
     * and upserts them into the local DB cache.
     * Called manually or by the scheduler.
     *
     * NOT @Transactional — partial success is acceptable; per-client try-catch
     * prevents
     * any single failure from rolling back the entire batch via rollback-only
     * marking.
     */
    public Map<String, Object> syncClientsAndRequesters() {
        if (!superOpsClient.isEnabled()) {
            return Map.of("status", "skipped", "reason", "SuperOps integration is disabled");
        }

        LocalDateTime now = LocalDateTime.now();
        log.info("[SuperOps] Starting clients & requesters cache sync...");

        // 1. Fetch all clients from SuperOps (paginated — fetches every single client)
        List<Map<String, String>> clients = superOpsClient.getAllClientsPaginated();
        int clientsUpserted = 0;

        for (Map<String, String> c : clients) {
            String accountId = c.get("clientId");
            String name = c.get("clientName");
            if (accountId == null || name == null)
                continue;

            SuperOpsClientCache cached = clientCacheRepository.findByAccountId(accountId)
                    .orElse(SuperOpsClientCache.builder().accountId(accountId).build());

            cached.setName(name);
            cached.setStatus(c.get("status"));
            cached.setSyncedAt(now);
            clientCacheRepository.save(cached);
            clientsUpserted++;
        }

        log.info("[SuperOps] Upserted {} clients into cache", clientsUpserted);

        // 2. Fetch users per client — SuperOps requires a clientId for user queries,
        // and the requester cache table has client_id NOT NULL, so we must set it.
        int requestersUpserted = 0;
        for (SuperOpsClientCache client : clientCacheRepository.findAllByOrderByNameAsc()) {
            try {
                List<Map<String, String>> users = superOpsClient.getAllClientUsersPaginated(client.getAccountId());
                for (Map<String, String> u : users) {
                    String userId = u.get("userId");
                    if (userId == null)
                        continue;

                    SuperOpsRequesterCache cached = requesterCacheRepository.findByUserId(userId)
                            .orElse(SuperOpsRequesterCache.builder()
                                    .userId(userId)
                                    .clientId(client.getAccountId())
                                    .build());

                    cached.setClientId(client.getAccountId());
                    cached.setFirstName(u.get("firstName"));
                    cached.setLastName(u.get("lastName"));
                    cached.setEmail(u.get("email"));
                    cached.setSyncedAt(now);
                    requesterCacheRepository.save(cached);
                    requestersUpserted++;
                }
            } catch (Exception e) {
                log.warn("[SuperOps] Could not fetch users for client {}: {}", client.getAccountId(), e.getMessage());
            }
        }

        log.info("[SuperOps] Upserted {} requesters into cache", requestersUpserted);

        return Map.of(
                "status", "done",
                "clientsUpserted", clientsUpserted,
                "requestersUpserted", requestersUpserted,
                "syncedAt", now.toString());
    }

    /** Returns cached clients list (fast — no SuperOps API call). */
    public List<SuperOpsClientCache> getCachedClients() {
        return clientCacheRepository.findAllByOrderByNameAsc();
    }

    /**
     * Returns cached clients with requester counts — used by the Companies dashboard.
     * Fast — no SuperOps API call, all data comes from local DB.
     */
    public List<Map<String, Object>> getCachedClientsWithStats() {
        return clientCacheRepository.findAllByOrderByNameAsc().stream()
                .map(c -> {
                    Map<String, Object> m = new java.util.LinkedHashMap<>();
                    m.put("accountId",      c.getAccountId());
                    m.put("name",           c.getName());
                    m.put("status",         c.getStatus());
                    m.put("syncedAt",       c.getSyncedAt() != null ? c.getSyncedAt().toString() : null);
                    m.put("requesterCount", requesterCacheRepository.countByClientId(c.getAccountId()));
                    return m;
                })
                .collect(Collectors.toList());
    }

    /**
     * Returns cached requesters for a specific client (fast — no SuperOps API
     * call).
     */
    public List<SuperOpsRequesterCache> getCachedRequesters(String clientId) {
        if (clientId == null || clientId.isBlank()) {
            return requesterCacheRepository.findAllByOrderByClientIdAscFirstNameAsc();
        }
        return requesterCacheRepository.findByClientIdOrderByFirstNameAsc(clientId);
    }

    // ─── COMPANY SYNC ────────────────────────────────────────────────────────

    /**
     * Syncs VegaOps companies (from Identity Service) to SuperOps as clients.
     * For each company:
     * - If already mapped, skip
     * - If a SuperOps client with the same name exists, link them
     * - Otherwise, create a new SuperOps client and link
     * Returns a summary map.
     */
    @Transactional
    public Map<String, Object> syncCompanies() {
        if (!superOpsClient.isEnabled()) {
            return Map.of("status", "skipped", "reason", "SuperOps integration is disabled");
        }

        // 1. Fetch VegaOps companies from Identity Service
        List<Map> vegaCompanies;
        try {
            vegaCompanies = buildIdentityClient()
                    .get()
                    .uri("/identity/companies")
                    .retrieve()
                    .bodyToFlux(Map.class)
                    .collectList()
                    .block();
        } catch (Exception e) {
            log.error("[SuperOps] Failed to fetch companies from Identity Service: {}", e.getMessage());
            return Map.of("status", "error", "reason", "Could not reach Identity Service: " + e.getMessage());
        }

        if (vegaCompanies == null || vegaCompanies.isEmpty()) {
            return Map.of("status", "done", "created", 0, "linked", 0, "skipped", 0);
        }

        // 2. Fetch current SuperOps clients (paginated — for name-based matching)
        List<Map<String, String>> superOpsClients = superOpsClient.getAllClientsPaginated();
        Map<String, String> clientNameToId = new java.util.HashMap<>();
        for (Map<String, String> c : superOpsClients) {
            if (c.get("clientName") != null && c.get("clientId") != null) {
                clientNameToId.put(c.get("clientName").toLowerCase().trim(), c.get("clientId"));
            }
        }

        int created = 0, linked = 0, skipped = 0;

        for (Map company : vegaCompanies) {
            String companyId = String.valueOf(company.getOrDefault("id", ""));
            String companyName = String.valueOf(company.getOrDefault("displayName",
                    company.getOrDefault("name", "")));

            if (companyId.isBlank() || companyName.isBlank()) {
                skipped++;
                continue;
            }

            // Already mapped → skip
            if (companyMappingRepository.existsByVegaOpsCompanyId(companyId)) {
                skipped++;
                continue;
            }

            // Try to find by name in SuperOps
            String matchedClientId = clientNameToId.get(companyName.toLowerCase().trim());

            if (matchedClientId != null) {
                // Link to existing SuperOps client
                companyMappingRepository.save(SuperOpsCompanyMapping.builder()
                        .vegaOpsCompanyId(companyId)
                        .vegaOpsCompanyName(companyName)
                        .superOpsClientId(matchedClientId)
                        .superOpsClientName(companyName)
                        .syncedAt(LocalDateTime.now())
                        .build());
                log.info("[SuperOps] Linked company '{}' → SuperOps client {}", companyName, matchedClientId);
                linked++;
            } else {
                // Create new SuperOps client
                Optional<String> newClientId = superOpsClient.createClient(companyName);
                if (newClientId.isPresent()) {
                    companyMappingRepository.save(SuperOpsCompanyMapping.builder()
                            .vegaOpsCompanyId(companyId)
                            .vegaOpsCompanyName(companyName)
                            .superOpsClientId(newClientId.get())
                            .superOpsClientName(companyName)
                            .syncedAt(LocalDateTime.now())
                            .build());
                    log.info("[SuperOps] Created SuperOps client for company '{}' → {}", companyName,
                            newClientId.get());
                    created++;
                } else {
                    log.warn("[SuperOps] Could not create SuperOps client for company '{}'", companyName);
                    skipped++;
                }
            }
        }

        return Map.of(
                "status", "done",
                "total", vegaCompanies.size(),
                "created", created,
                "linked", linked,
                "skipped", skipped);
    }

    // ─── COMPANY + USERS FULL SYNC ────────────────────────────────────────────

    /**
     * Full sync: creates/links VegaOps companies in SuperOps as clients, then
     * creates each company's VegaOps users as SuperOps requesters under that
     * client.
     *
     * Idempotent — already-synced users (tracked in superops_user_mappings) are
     * skipped.
     */
    @Transactional
    public Map<String, Object> syncCompaniesWithUsers() {
        if (!superOpsClient.isEnabled()) {
            return Map.of("status", "skipped", "reason", "SuperOps integration is disabled");
        }

        // Step 1: sync companies first (creates/links clients in SuperOps)
        Map<String, Object> companySyncResult = syncCompanies();
        log.info("[SuperOps] Company sync complete: {}", companySyncResult);

        // Step 2: for each mapping, sync its users
        List<SuperOpsCompanyMapping> mappings = companyMappingRepository.findAllByOrderByVegaOpsCompanyNameAsc();

        int usersCreated = 0;
        int usersSkipped = 0;
        int usersFailed = 0;

        WebClient identityClient = buildIdentityClient();

        for (SuperOpsCompanyMapping mapping : mappings) {
            String vegaOpsCompanyId = mapping.getVegaOpsCompanyId();
            String superOpsClientId = mapping.getSuperOpsClientId();

            if (superOpsClientId == null || superOpsClientId.isBlank()) {
                log.warn("[SuperOps] Company {} has no superOpsClientId — skipping user sync",
                        mapping.getVegaOpsCompanyName());
                continue;
            }

            // Fetch users of this company from Identity Service
            List<LinkedHashMap> companyUsers;
            try {
                companyUsers = identityClient.get()
                        .uri("/identity/companies/{id}/users", vegaOpsCompanyId)
                        .retrieve()
                        .bodyToFlux(LinkedHashMap.class)
                        .collectList()
                        .block();
            } catch (Exception e) {
                log.error("[SuperOps] Could not fetch users for company {}: {}", vegaOpsCompanyId, e.getMessage());
                continue;
            }

            if (companyUsers == null || companyUsers.isEmpty())
                continue;

            log.info("[SuperOps] Syncing {} users for company '{}' → SuperOps client {}",
                    companyUsers.size(), mapping.getVegaOpsCompanyName(), superOpsClientId);

            for (LinkedHashMap user : companyUsers) {
                String vegaOpsUserId = String.valueOf(user.getOrDefault("id", ""));
                String email = String.valueOf(user.getOrDefault("email", ""));
                String displayName = String.valueOf(user.getOrDefault("displayName", ""));

                if (vegaOpsUserId.isBlank() || email.isBlank()) {
                    usersSkipped++;
                    continue;
                }

                // Already mapped → skip
                if (userMappingRepository.findByVegaOpsUserId(vegaOpsUserId).isPresent()) {
                    usersSkipped++;
                    continue;
                }

                // Parse first/last name from displayName (best-effort)
                String[] nameParts = displayName.trim().split("\\s+", 2);
                String firstName = nameParts.length > 0 ? nameParts[0] : "";
                String lastName = nameParts.length > 1 ? nameParts[1] : "";

                // Create in SuperOps
                Optional<String> superOpsUserIdOpt = superOpsClient.createClientUser(
                        superOpsClientId, firstName, lastName, email);

                if (superOpsUserIdOpt.isPresent()) {
                    String superOpsUserId = superOpsUserIdOpt.get();

                    // Store mapping so future syncs skip this user
                    userMappingRepository.save(SuperOpsUserMapping.builder()
                            .vegaOpsUserId(vegaOpsUserId)
                            .vegaOpsUsername(String.valueOf(user.getOrDefault("username", "")))
                            .vegaOpsEmail(email)
                            .superOpsUserId(superOpsUserId)
                            .superOpsFirstName(firstName)
                            .superOpsLastName(lastName)
                            .superOpsEmail(email)
                            .mappingType("REQUESTER")
                            .superOpsClientId(superOpsClientId)
                            .build());

                    usersCreated++;
                    log.info("[SuperOps] Created requester '{}' under client {} → superOpsUserId={}",
                            email, superOpsClientId, superOpsUserId);
                } else {
                    usersFailed++;
                }
            }
        }

        log.info("[SuperOps] Company+users sync done — usersCreated={}, usersSkipped={}, usersFailed={}",
                usersCreated, usersSkipped, usersFailed);

        return Map.of(
                "status", "done",
                "companySyncResult", companySyncResult,
                "usersCreated", usersCreated,
                "usersSkipped", usersSkipped,
                "usersFailed", usersFailed);
    }

    /**
     * Fetches all clients + their requesters from the SuperOps API and pushes
     * them into the Identity-Service so they appear as VegaOps companies with users.
     * Called by POST /superops/companies/sync-from-portal.
     */
    public Map<String, Object> syncCompaniesFromPortal() {
        if (!superOpsClient.isEnabled()) {
            return Map.of("status", "skipped", "reason", "SuperOps integration is disabled");
        }

        log.info("[SuperOps] Starting sync-from-portal: fetching all clients (paginated)...");
        List<Map<String, String>> clients = superOpsClient.getAllClientsPaginated();

        if (clients.isEmpty()) {
            return Map.of("status", "skipped", "reason", "No clients returned from SuperOps");
        }

        // Build payload: each client with its requesters
        List<Map<String, Object>> payload = new java.util.ArrayList<>();
        for (Map<String, String> client : clients) {
            String clientId = client.get("clientId");
            String clientName = client.get("clientName");
            if (clientId == null || clientName == null) continue;

            List<Map<String, String>> requesters;
            try {
                requesters = superOpsClient.getAllClientUsersPaginated(clientId);
            } catch (Exception e) {
                log.warn("[SuperOps] Could not fetch requesters for client {}: {}", clientId, e.getMessage());
                requesters = List.of();
            }

            // Also update local cache
            LocalDateTime now = LocalDateTime.now();
            SuperOpsClientCache cached = clientCacheRepository.findByAccountId(clientId)
                    .orElse(SuperOpsClientCache.builder().accountId(clientId).build());
            cached.setName(clientName);
            cached.setStatus(client.get("status"));
            cached.setSyncedAt(now);
            clientCacheRepository.save(cached);

            Map<String, Object> entry = new java.util.LinkedHashMap<>();
            entry.put("clientId",   clientId);
            entry.put("clientName", clientName);
            entry.put("status",     client.getOrDefault("status", "Active"));
            entry.put("requesters", requesters);
            payload.add(entry);
        }

        // Call Identity-Service to upsert companies and users
        try {
            WebClient identityClient = buildIdentityClient();
            Map<?, ?> result = identityClient.post()
                    .uri("/identity/companies/superops-sync")
                    .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                    .bodyValue(Map.of("clients", payload))
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block(java.time.Duration.ofSeconds(120));

            log.info("[SuperOps] sync-from-portal complete: {}", result);
            return result != null ? (Map<String, Object>) result
                    : Map.of("status", "done", "clients", payload.size());

        } catch (Exception e) {
            log.error("[SuperOps] sync-from-portal Identity-Service call failed: {}", e.getMessage(), e);
            return Map.of("status", "error", "message", e.getMessage(),
                    "clientsFetched", payload.size());
        }
    }

    // ─── TECHNICIANS CACHE SYNC ─────────────────────────────────────────────

    /**
     * Pulls ALL technicians (MSP staff) from SuperOps and upserts into the local DB cache.
     * Returns summary with count.
     */
    public Map<String, Object> syncTechnicians() {
        if (!superOpsClient.isEnabled()) {
            return Map.of("status", "skipped", "reason", "SuperOps integration is disabled");
        }

        LocalDateTime now = LocalDateTime.now();
        log.info("[SuperOps] Starting technicians cache sync...");

        List<Map<String, String>> technicians = superOpsClient.getAllTechniciansPaginated();
        int upserted = 0;

        for (Map<String, String> t : technicians) {
            String userId = t.get("userId");
            if (userId == null) continue;

            SuperOpsTechnicianCache cached = technicianCacheRepository.findByUserId(userId)
                    .orElse(SuperOpsTechnicianCache.builder().userId(userId).build());

            cached.setFirstName(t.get("firstName"));
            cached.setLastName(t.get("lastName"));
            cached.setEmail(t.get("email"));
            cached.setSyncedAt(now);
            technicianCacheRepository.save(cached);
            upserted++;
        }

        log.info("[SuperOps] Upserted {} technicians into cache", upserted);
        return Map.of("status", "done", "techniciansUpserted", upserted, "syncedAt", now.toString());
    }

    /** Returns cached technicians list (fast — no SuperOps API call). */
    public List<SuperOpsTechnicianCache> getCachedTechnicians() {
        return technicianCacheRepository.findAllByOrderByFirstNameAsc();
    }

    // ─── FULL PORTAL SYNC (every 7 hours) ────────────────────────────────────

    /**
     * Master sync — pulls EVERY entity from SuperOps and persists locally:
     *   1. ALL clients (companies) — paginated
     *   2. ALL requesters per client — paginated
     *   3. ALL technicians (MSP staff) — paginated
     *   4. ALL tickets — paginated (full re-import / upsert)
     *   5. Push companies + requesters to Identity-Service
     *
     * Runs every 7 hours via scheduler. Can also be triggered manually via
     * POST /superops/sync/full
     */
    public Map<String, Object> fullPortalSync() {
        if (!superOpsClient.isEnabled()) {
            return Map.of("status", "skipped", "reason", "SuperOps integration is disabled");
        }

        log.info("[SuperOps] ═══════════════════════════════════════════════════════════");
        log.info("[SuperOps] FULL PORTAL SYNC starting — fetching ALL entities...");
        log.info("[SuperOps] ═══════════════════════════════════════════════════════════");

        LocalDateTime syncStart = LocalDateTime.now();
        Map<String, Object> results = new java.util.LinkedHashMap<>();

        // 1. Sync ALL clients + requesters (paginated)
        try {
            Map<String, Object> clientResult = syncClientsAndRequesters();
            results.put("clients", clientResult);
            log.info("[SuperOps] Full sync — clients + requesters done: {}", clientResult);
        } catch (Exception e) {
            log.error("[SuperOps] Full sync — clients + requesters failed: {}", e.getMessage());
            results.put("clients", Map.of("status", "error", "message", e.getMessage()));
        }

        // 2. Sync ALL technicians (paginated)
        try {
            Map<String, Object> techResult = syncTechnicians();
            results.put("technicians", techResult);
            log.info("[SuperOps] Full sync — technicians done: {}", techResult);
        } catch (Exception e) {
            log.error("[SuperOps] Full sync — technicians failed: {}", e.getMessage());
            results.put("technicians", Map.of("status", "error", "message", e.getMessage()));
        }

        // 3. Sync ALL tickets (page-by-page to avoid loading 80k+ tickets into memory)
        try {
            int created = 0, updated = 0, totalFetched = 0;
            int page = 0;
            boolean hasMore = true;

            while (hasMore) {
                List<SuperOpsTicket> batch = superOpsClient.getTicketPage(page, 100);
                if (batch.isEmpty()) break;
                totalFetched += batch.size();

                for (SuperOpsTicket soTicket : batch) {
                    try {
                        Optional<Ticket> existing = ticketRepository.findBySuperOpsTicketId(soTicket.getTicketId());
                        if (existing.isPresent()) {
                            if (syncExistingTicket(existing.get(), soTicket)) updated++;
                        } else {
                            importFromSuperOps(soTicket);
                            created++;
                        }
                    } catch (Exception e) {
                        log.error("[SuperOps] Full sync — error processing ticket {}: {}",
                                soTicket.getTicketId(), e.getMessage());
                    }
                }

                hasMore = batch.size() == 100;
                page++;

                if (page % 100 == 0) {
                    log.info("[SuperOps] Full sync — ticket progress: {} fetched, {} created, {} updated (page {})",
                            totalFetched, created, updated, page);
                }

                if (page > 1000) {
                    log.warn("[SuperOps] Full sync — hit 100,000 ticket safety cap at page {}", page);
                    break;
                }
            }

            results.put("tickets", Map.of(
                    "totalFetched", totalFetched,
                    "created", created,
                    "updated", updated,
                    "pages", page
            ));
            log.info("[SuperOps] Full sync — tickets done: {} fetched, {} created, {} updated ({} pages)",
                    totalFetched, created, updated, page);
        } catch (Exception e) {
            log.error("[SuperOps] Full sync — tickets failed: {}", e.getMessage());
            results.put("tickets", Map.of("status", "error", "message", e.getMessage()));
        }

        // 4. Sync companies to Identity-Service
        try {
            Map<String, Object> portalResult = syncCompaniesFromPortal();
            results.put("identitySync", portalResult);
            log.info("[SuperOps] Full sync — identity sync done: {}", portalResult);
        } catch (Exception e) {
            log.error("[SuperOps] Full sync — identity sync failed: {}", e.getMessage());
            results.put("identitySync", Map.of("status", "error", "message", e.getMessage()));
        }

        long durationSec = java.time.Duration.between(syncStart, LocalDateTime.now()).getSeconds();
        results.put("status", "done");
        results.put("durationSeconds", durationSec);
        results.put("syncedAt", syncStart.toString());

        log.info("[SuperOps] ═══════════════════════════════════════════════════════════");
        log.info("[SuperOps] FULL PORTAL SYNC completed in {}s", durationSec);
        log.info("[SuperOps] ═══════════════════════════════════════════════════════════");

        // Reset incremental sync time so next incremental picks up from now
        lastSyncTime.set(syncStart);

        return results;
    }

    /**
     * Rolls the sync cutoff back by 10 minutes so the full-resync safety net
     * catches any edge-case missed updates.
     */
    public void resetSyncTime() {
        lastSyncTime.set(LocalDateTime.now().minusMinutes(10));
    }

    /** Returns all stored company ↔ SuperOps client mappings. */
    public List<SuperOpsCompanyMapping> getCompanyMappings() {
        return companyMappingRepository.findAllByOrderByVegaOpsCompanyNameAsc();
    }

    // ─── UPDATED-TIME HELPER ──────────────────────────────────────────────────

    /**
     * Returns true if the SuperOps ticket's updatedTime is after the given cutoff.
     * SuperOps returns updatedTime as epoch-milliseconds (string) or ISO-8601.
     * Always returns true if updatedTime cannot be parsed (safe default).
     */
    private boolean isUpdatedAfter(SuperOpsTicket ticket, LocalDateTime cutoff) {
        String raw = ticket.getUpdatedTime();
        if (raw == null || raw.isBlank())
            return true; // unknown → process to be safe

        try {
            // Try epoch milliseconds first (most common in SuperOps)
            long epochMs = Long.parseLong(raw.trim());
            LocalDateTime updated = LocalDateTime.ofInstant(Instant.ofEpochMilli(epochMs), ZoneOffset.UTC);
            return updated.isAfter(cutoff);
        } catch (NumberFormatException ignored) {
            // Fall through to ISO-8601 parse
        }

        try {
            LocalDateTime updated = LocalDateTime.parse(raw.trim());
            return updated.isAfter(cutoff);
        } catch (Exception ignored) {
            return true; // cannot parse → process to be safe
        }
    }

    // ─── MAPPING HELPERS ──────────────────────────────────────────────────────

    private TicketStatus mapSuperOpsStatusToVegaOps(String superOpsStatus) {
        if (superOpsStatus == null)
            return TicketStatus.NEW;
        // Normalise to lowercase, trim, replace spaces with underscores for matching
        String key = superOpsStatus.toLowerCase().trim()
                .replace(" > ", "_gt_") // e.g. "Waiting > Client Response" → "waiting_gt_client_response"
                .replace("/", "_or_") // e.g. "Parts/Spares" → "parts_or_spares"
                .replace(" ", "_")
                .replace("-", "_");
        return switch (key) {
            // ── Active ───────────────────────────────────────────────────────
            case "new" -> TicketStatus.NEW;
            case "unassigned" -> TicketStatus.UNASSIGNED;
            case "assigned" -> TicketStatus.ASSIGNED;
            case "work_in_progress" -> TicketStatus.WORK_IN_PROGRESS;
            case "open" -> TicketStatus.ASSIGNED; // map legacy Open → Assigned
            case "in_progress" -> TicketStatus.WORK_IN_PROGRESS;

            // ── On hold / waiting ────────────────────────────────────────────
            case "on_hold" -> TicketStatus.ON_HOLD;
            case "client_updated" -> TicketStatus.CLIENT_UPDATED;
            case "follow_up" -> TicketStatus.FOLLOW_UP;
            case "follow_up_01" -> TicketStatus.FOLLOW_UP_01;
            case "follow_up_02" -> TicketStatus.FOLLOW_UP_02;
            case "follow_up_03" -> TicketStatus.FOLLOW_UP_03;
            case "waiting_gt_client_response" -> TicketStatus.WAITING_CLIENT_RESPONSE;
            case "waiting_gt_client_approval" -> TicketStatus.WAITING_CLIENT_APPROVAL;
            case "waiting_gt_client_verification" -> TicketStatus.WAITING_CLIENT_VERIFICATION;
            case "waiting_gt_3rd_party_vendor" -> TicketStatus.WAITING_3RD_PARTY_VENDOR;
            case "waiting_gt_parts_or_spares" -> TicketStatus.WAITING_PARTS_SPARES;
            case "waiting_gt_quote_request_or_rma" -> TicketStatus.WAITING_QUOTE_REQUEST_RMA;
            case "waiting_gt_tech_next_action" -> TicketStatus.WAITING_TECH_NEXT_ACTION;
            // Legacy pending mappings
            case "pending_user" -> TicketStatus.WAITING_CLIENT_RESPONSE;
            case "pending_vendor" -> TicketStatus.WAITING_3RD_PARTY_VENDOR;

            // ── Scheduled ───────────────────────────────────────────────────
            case "scheduled_gt_maintenance" -> TicketStatus.SCHEDULED_MAINTENANCE;
            case "scheduled_gt_on_site" -> TicketStatus.SCHEDULED_ON_SITE;
            case "scheduled_gt_on_or_off_boarding" -> TicketStatus.SCHEDULED_ONBOARDING;
            case "scheduled_gt_with_client" -> TicketStatus.SCHEDULED_WITH_CLIENT;
            case "scheduled_gt_with_vendor" -> TicketStatus.SCHEDULED_WITH_VENDOR;

            // ── Escalation ──────────────────────────────────────────────────
            case "escalate_gt_manager_review" -> TicketStatus.ESCALATE_MANAGER_REVIEW;

            // ── Terminal ────────────────────────────────────────────────────
            case "resolved" -> TicketStatus.RESOLVED;
            case "resolved_gt_no_user_response" -> TicketStatus.RESOLVED_NO_USER_RESPONSE;
            case "closed" -> TicketStatus.CLOSED;
            case "cancelled" -> TicketStatus.CANCELLED;

            default -> TicketStatus.NEW;
        };
    }

    private TicketPriority mapSuperOpsPriorityToVegaOps(String superOpsPriority) {
        if (superOpsPriority == null)
            return TicketPriority.MEDIUM;
        return switch (superOpsPriority.toLowerCase()) {
            case "low" -> TicketPriority.LOW;
            case "medium" -> TicketPriority.MEDIUM;
            case "high" -> TicketPriority.HIGH;
            case "urgent" -> TicketPriority.CRITICAL;
            default -> TicketPriority.MEDIUM;
        };
    }

    private TicketCategory mapSuperOpsCategoryToVegaOps(String category) {
        if (category == null)
            return TicketCategory.OTHER;
        try {
            return TicketCategory.valueOf(category.toUpperCase());
        } catch (IllegalArgumentException e) {
            return TicketCategory.OTHER;
        }
    }

    private String generateImportedTicketNumber(SuperOpsTicket soTicket) {
        if (soTicket.getDisplayId() != null && !soTicket.getDisplayId().isBlank()) {
            return "SO-" + soTicket.getDisplayId();
        }
        String id = soTicket.getTicketId();
        return "SO-" + (id != null ? id.substring(0, Math.min(8, id.length())) : "UNK");
    }
}
