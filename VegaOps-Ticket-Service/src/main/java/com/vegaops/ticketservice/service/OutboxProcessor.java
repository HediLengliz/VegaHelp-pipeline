package com.vegaops.ticketservice.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.ticketservice.entity.SuperOpsSyncOutbox;
import com.vegaops.ticketservice.entity.SuperOpsSyncOutbox.Operation;
import com.vegaops.ticketservice.entity.SuperOpsSyncOutbox.Status;
import com.vegaops.ticketservice.entity.Ticket;
import com.vegaops.ticketservice.integration.superops.SuperOpsTicketClient;
import com.vegaops.ticketservice.integration.superops.dto.SuperOpsCreateTicketInput;
import com.vegaops.ticketservice.integration.superops.dto.SuperOpsCreateTicketResponse;
import com.vegaops.ticketservice.repository.SuperOpsSyncOutboxRepository;
import com.vegaops.ticketservice.repository.TicketRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Processes the SuperOps sync outbox every 5 seconds.
 *
 * For each PENDING entry whose nextRetryAt <= now:
 *   1. Mark PROCESSING (prevents double-processing on multi-instance deploys)
 *   2. Execute the SuperOps API call
 *   3a. On success → mark DONE, update ticket.superOpsSyncStatus = SYNCED
 *   3b. On failure → increment attempts, schedule next retry with exponential
 *       backoff (5s → 25s → 2m → 10m → 50m), mark FAILED after maxAttempts
 *
 * The circuit breaker in SuperOpsTicketClient short-circuits all calls when
 * SuperOps is down — no retries waste threads.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class OutboxProcessor {

    private static final int BATCH_SIZE = 20;

    private final SuperOpsSyncOutboxRepository outboxRepository;
    private final TicketRepository             ticketRepository;
    private final SuperOpsTicketClient         superOpsClient;
    private final ObjectMapper                 objectMapper;

    @Scheduled(fixedDelay = 5000)
    @Transactional
    public void process() {
        if (!superOpsClient.isEnabled()) return;
        if (superOpsClient.isCircuitOpen()) {
            log.debug("[Outbox] Circuit is OPEN — skipping this cycle");
            return;
        }

        List<SuperOpsSyncOutbox> entries =
                outboxRepository.findPendingEntries(LocalDateTime.now(), BATCH_SIZE);

        if (entries.isEmpty()) return;

        log.info("[Outbox] Processing {} pending entries", entries.size());

        for (SuperOpsSyncOutbox entry : entries) {
            entry.setStatus(Status.PROCESSING);
            outboxRepository.save(entry);
            processEntry(entry);
        }
    }

    private void processEntry(SuperOpsSyncOutbox entry) {
        try {
            boolean success = execute(entry);

            if (success) {
                entry.setStatus(Status.DONE);
                entry.setProcessedAt(LocalDateTime.now());
                outboxRepository.save(entry);
                markTicketSynced(entry.getTicketId());
                log.info("[Outbox] DONE — ticketId={} op={}", entry.getTicketId(), entry.getOperation());
            } else {
                scheduleRetry(entry, "SuperOps returned failure (check API key / client config)");
            }

        } catch (Exception e) {
            scheduleRetry(entry, e.getMessage());
        }
    }

    private boolean execute(SuperOpsSyncOutbox entry) throws Exception {
        Map<String, Object> payload = entry.getPayload() != null
                ? objectMapper.readValue(entry.getPayload(), new TypeReference<>() {})
                : Map.of();

        return switch (entry.getOperation()) {
            case CREATE        -> executeCreate(entry, payload);
            case UPDATE_STATUS -> executeUpdateStatus(payload);
            case UPDATE_FIELDS -> executeUpdateFields(payload);
            case DELETE        -> executeDelete(payload);
            case COMMENT       -> executeComment(payload);
        };
    }

    private boolean executeCreate(SuperOpsSyncOutbox entry, Map<String, Object> payload) {
        SuperOpsCreateTicketInput input = SuperOpsCreateTicketInput.builder()
                .subject((String) payload.get("subject"))
                .priority((String) payload.get("priority"))
                .source("FORM")
                .clientId((String) payload.get("superOpsClientId"))
                .superOpsRequesterId((String) payload.get("superOpsRequesterId"))
                .superOpsTechnicianId((String) payload.get("superOpsTechnicianId"))
                .requesterEmail((String) payload.get("requesterEmail"))
                .requesterName((String) payload.get("requesterName"))
                .build();

        Optional<SuperOpsCreateTicketResponse> result = superOpsClient.createTicket(input);
        result.ifPresent(resp -> {
            ticketRepository.linkToSuperOps(entry.getTicketId(), resp.getId(), resp.getTicketNumber());
            log.info("[Outbox] Linked ticket {} → superOpsId={} displayId={}",
                    entry.getTicketNumber(), resp.getId(), resp.getTicketNumber());
        });
        return result.isPresent();
    }

    private boolean executeUpdateStatus(Map<String, Object> payload) {
        return superOpsClient.updateTicketStatus(
                (String) payload.get("superOpsTicketId"),
                (String) payload.get("status"),
                (String) payload.get("resolution")
        );
    }

    private boolean executeUpdateFields(Map<String, Object> payload) {
        return superOpsClient.updateTicketFields(
                (String) payload.get("superOpsTicketId"),
                (String) payload.get("subject"),
                (String) payload.get("priority"),
                null
        );
    }

    private boolean executeDelete(Map<String, Object> payload) {
        return superOpsClient.updateTicketStatus(
                (String) payload.get("superOpsTicketId"),
                "CLOSED",
                "Deleted from VegaOps"
        );
    }

    private boolean executeComment(Map<String, Object> payload) {
        boolean isPublic = Boolean.TRUE.equals(payload.get("isPublic"));
        return superOpsClient.addComment(
                (String) payload.get("superOpsTicketId"),
                (String) payload.get("content"),
                isPublic
        );
    }

    private void scheduleRetry(SuperOpsSyncOutbox entry, String error) {
        int attempts = entry.getAttempts() + 1;
        entry.setAttempts(attempts);
        entry.setLastError(error != null && error.length() > 500 ? error.substring(0, 500) : error);

        if (attempts >= entry.getMaxAttempts()) {
            entry.setStatus(Status.FAILED);
            markTicketSyncFailed(entry.getTicketId(), error);
            log.error("[Outbox] FAILED after {} attempts — ticketId={} op={} error={}",
                    attempts, entry.getTicketId(), entry.getOperation(), error);
        } else {
            // Exponential backoff: 5s, 25s, 2m05s, 10m25s, 52m05s
            long backoffSeconds = (long) Math.pow(5, attempts);
            entry.setStatus(Status.PENDING);
            entry.setNextRetryAt(LocalDateTime.now().plusSeconds(backoffSeconds));
            log.warn("[Outbox] Retry {}/{} in {}s — ticketId={} op={} error={}",
                    attempts, entry.getMaxAttempts(), backoffSeconds,
                    entry.getTicketId(), entry.getOperation(), error);
        }

        outboxRepository.save(entry);
    }

    private void markTicketSynced(UUID ticketId) {
        ticketRepository.findById(ticketId).ifPresent(t -> {
            t.setSuperOpsSyncStatus("SYNCED");
            t.setSuperOpsSyncError(null);
            ticketRepository.save(t);
        });
    }

    private void markTicketSyncFailed(UUID ticketId, String error) {
        ticketRepository.findById(ticketId).ifPresent(t -> {
            t.setSuperOpsSyncStatus("PUSH_FAILED");
            t.setSuperOpsSyncError(error != null && error.length() > 500 ? error.substring(0, 500) : error);
            ticketRepository.save(t);
        });
    }
}
