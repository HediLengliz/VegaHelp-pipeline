package com.vegaops.ticketservice.service;

import com.vegaops.ticketservice.entity.Ticket;
import com.vegaops.ticketservice.entity.enums.TicketCategory;
import com.vegaops.ticketservice.entity.enums.TicketPriority;
import com.vegaops.ticketservice.entity.enums.TicketSource;
import com.vegaops.ticketservice.entity.enums.TicketStatus;
import com.vegaops.ticketservice.integration.superops.SuperOpsTicketClient;
import com.vegaops.ticketservice.integration.superops.dto.SuperOpsCreateTicketInput;
import com.vegaops.ticketservice.integration.superops.dto.SuperOpsCreateTicketResponse;
import com.vegaops.ticketservice.integration.superops.dto.SuperOpsTicket;
import com.vegaops.ticketservice.repository.TicketRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

// Service responsible for synchronizing tickets between VegaOps and SuperOps. Handles both pushing updates from VegaOps to SuperOps and pulling recent changes from SuperOps to update VegaOps tickets or create new ones.
@Service
@RequiredArgsConstructor
@Slf4j
public class SuperOpsSyncService {

    private final SuperOpsTicketClient superOpsClient;
    private final TicketRepository ticketRepository;

    // ─── PUSH: VegaOps → SuperOps ────────────────────────────────────────────

    // Called after a new ticket is created in VegaOps. Pushes it to SuperOps and stores the SuperOps ticketId for future syncs.
    @Async
    @Transactional
    public void pushNewTicket(Ticket ticket) {
        if (!superOpsClient.isEnabled()) return;

        log.info("[SuperOps] Pushing new ticket: {}", ticket.getTicketNumber());

        SuperOpsCreateTicketInput input = SuperOpsCreateTicketInput.builder()
                .subject(ticket.getSubject())
                .description(buildDescription(ticket))
                .priority(ticket.getPriority() != null ? ticket.getPriority().name() : "MEDIUM")
                .requesterEmail(ticket.getRequesterEmail())
                .requesterName(ticket.getRequesterName())
                .build();

        Optional<SuperOpsCreateTicketResponse> result = superOpsClient.createTicket(input);

        result.ifPresentOrElse(
                response -> {
                    // Store SuperOps ticketId back on the VegaOps ticket
                    ticketRepository.findById(ticket.getId()).ifPresent(t -> {
                        t.setSuperOpsTicketId(response.getId());
                        ticketRepository.save(t);
                        log.info("[SuperOps] Ticket {} linked to SuperOps ticketId={} displayId={}",
                                ticket.getTicketNumber(), response.getId(), response.getTicketNumber());
                    });
                },
                () -> log.warn("[SuperOps] Could not push ticket {} — no response", ticket.getTicketNumber())
        );
    }

    // Called after a ticket is updated in VegaOps. Pushes status/priority changes to SuperOps.
    @Async
    public void pushStatusUpdate(Ticket ticket) {
        if (!superOpsClient.isEnabled()) return;
        if (ticket.getSuperOpsTicketId() == null) return;

        log.info("[SuperOps] Pushing status update for ticket {}: {}", ticket.getTicketNumber(), ticket.getStatus());

        superOpsClient.updateTicketStatus(
                ticket.getSuperOpsTicketId(),
                ticket.getStatus().name(),
                ticket.getResolution()
        );
    }

    // Called when a ticket is deleted in VegaOps. Since SuperOps doesn't have a "deleted" status, we mark it as CLOSED.
    @Async
    public void pushFieldUpdate(Ticket ticket) {
        if (!superOpsClient.isEnabled()) return;
        if (ticket.getSuperOpsTicketId() == null) return;

        log.info("[SuperOps] Pushing field update for ticket: {}", ticket.getTicketNumber());
        superOpsClient.updateTicketFields(
                ticket.getSuperOpsTicketId(),
                ticket.getSubject(),
                ticket.getPriority() != null ? ticket.getPriority().name() : null,
                ticket.getDescription()
        );
    }

    // Called after a ticket is deleted in VegaOps. Marks it as closed in SuperOps with a note that it was deleted.
    @Async
    public void pushDeletion(Ticket ticket) {
        if (!superOpsClient.isEnabled()) return;
        if (ticket.getSuperOpsTicketId() == null) return;

        log.info("[SuperOps] Pushing deletion (close) for ticket: {}", ticket.getTicketNumber());
        superOpsClient.updateTicketStatus(ticket.getSuperOpsTicketId(), "CLOSED", "Deleted from VegaOps");
    }
    @Async
    public void pushComment(Ticket ticket, String commentContent, boolean isPublic) {
        if (!superOpsClient.isEnabled()) return;
        if (ticket.getSuperOpsTicketId() == null) return;

        log.info("[SuperOps] Pushing comment to ticket: {}", ticket.getTicketNumber());
        superOpsClient.addComment(ticket.getSuperOpsTicketId(), commentContent, isPublic);
    }

    // ─── PULL: SuperOps → VegaOps ────────────────────────────────────────────
    @Transactional
    public void pullAndSync() {
        if (!superOpsClient.isEnabled()) return;

        log.info("[SuperOps] Starting pull sync from SuperOps...");

        List<SuperOpsTicket> superOpsTickets = superOpsClient.getRecentTickets(1, 50);

        int created = 0;
        int updated = 0;

        for (SuperOpsTicket soTicket : superOpsTickets) {
            try {
                Optional<Ticket> existing = ticketRepository.findBySuperOpsTicketId(soTicket.getTicketId());

                if (existing.isPresent()) {
                    // Ticket exists — sync fields that changed in SuperOps
                    Ticket ticket = existing.get();
                    boolean changed = false;

                    // Sync status
                    TicketStatus mappedStatus = mapSuperOpsStatusToVegaOps(soTicket.getStatus());
                    if (mappedStatus != null && mappedStatus != ticket.getStatus()
                            && !ticket.getStatus().isTerminal()) {
                        ticket.setStatus(mappedStatus);
                        if (soTicket.getResolutionCode() != null && !soTicket.getResolutionCode().isBlank()) {
                            ticket.setResolutionCode(soTicket.getResolutionCode());
                        }
                        log.info("[SuperOps] Updated ticket {} status to {}", ticket.getTicketNumber(), mappedStatus);
                        changed = true;
                    }

                    // Sync priority
                    TicketPriority mappedPriority = mapSuperOpsPriorityToVegaOps(soTicket.getPriority());
                    if (mappedPriority != null && mappedPriority != ticket.getPriority()) {
                        ticket.setPriority(mappedPriority);
                        log.info("[SuperOps] Updated ticket {} priority to {}", ticket.getTicketNumber(), mappedPriority);
                        changed = true;
                    }

                    // Sync subject if updated in SuperOps and not blank
                    if (soTicket.getSubject() != null && !soTicket.getSubject().isBlank()
                            && !soTicket.getSubject().equals(ticket.getSubject())) {
                        ticket.setSubject(soTicket.getSubject());
                        log.info("[SuperOps] Updated ticket {} subject", ticket.getTicketNumber());
                        changed = true;
                    }

                    // Sync technician assignment if not already assigned in VegaOps
                    if (ticket.getAssigneeEmail() == null && soTicket.getTechnicianEmail() != null) {
                        ticket.setAssigneeEmail(soTicket.getTechnicianEmail());
                        ticket.setAssigneeName(soTicket.getTechnicianName());
                        changed = true;
                    }

                    if (changed) {
                        ticket.setUpdatedBy("superops-sync");
                        ticketRepository.save(ticket);
                        updated++;
                    }

                } else {
                    // New ticket created by a tech in SuperOps — import it into VegaOps
                    importFromSuperOps(soTicket);
                    created++;
                }

            } catch (Exception e) {
                log.error("[SuperOps] Error processing ticket {}: {}", soTicket.getTicketId(), e.getMessage());
            }
        }

        log.info("[SuperOps] Pull sync complete — {} created, {} updated", created, updated);
    }

    // ─── IMPORT ───────────────────────────────────────────────────────────────

    private void importFromSuperOps(SuperOpsTicket soTicket) {
        if (soTicket.getSubject() == null || soTicket.getSubject().isBlank()) return;

        Ticket ticket = Ticket.builder()
                .ticketNumber(generateImportedTicketNumber(soTicket))
                .subject(soTicket.getSubject())
                .description(soTicket.getSubject()) // description not returned by SuperOps API directly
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
                .resolutionCode(soTicket.getResolutionCode())
                .createdBy("superops-sync")
                .build();

        ticketRepository.save(ticket);
        log.info("[SuperOps] Imported ticket from SuperOps: ticketId={} displayId={} → {}",
                soTicket.getTicketId(), soTicket.getDisplayId(), ticket.getTicketNumber());
    }

    // ─── MAPPING HELPERS ──────────────────────────────────────────────────────

    private TicketStatus mapSuperOpsStatusToVegaOps(String superOpsStatus) {
        if (superOpsStatus == null) return TicketStatus.OPEN;
        return switch (superOpsStatus.toLowerCase()) {
            case "open"         -> TicketStatus.OPEN;
            case "in_progress"  -> TicketStatus.IN_PROGRESS;
            case "on_hold"      -> TicketStatus.ON_HOLD;
            case "resolved"     -> TicketStatus.RESOLVED;
            case "closed"       -> TicketStatus.CLOSED;
            default             -> TicketStatus.OPEN;
        };
    }

    private TicketPriority mapSuperOpsPriorityToVegaOps(String superOpsPriority) {
        if (superOpsPriority == null) return TicketPriority.MEDIUM;
        return switch (superOpsPriority.toLowerCase()) {
            case "low"    -> TicketPriority.LOW;
            case "medium" -> TicketPriority.MEDIUM;
            case "high"   -> TicketPriority.HIGH;
            case "urgent" -> TicketPriority.CRITICAL;
            default       -> TicketPriority.MEDIUM;
        };
    }

    private TicketCategory mapSuperOpsCategoryToVegaOps(String category) {
        if (category == null) return TicketCategory.OTHER;
        try {
            return TicketCategory.valueOf(category.toUpperCase());
        } catch (IllegalArgumentException e) {
            return TicketCategory.OTHER;
        }
    }

    private String buildDescription(Ticket ticket) {
        StringBuilder sb = new StringBuilder();
        if (ticket.getDescription() != null) {
            sb.append(ticket.getDescription());
        }
        sb.append("\n\n---\nVegaOps Ticket: ").append(ticket.getTicketNumber());
        if (ticket.getRequesterDepartment() != null) {
            sb.append("\nDepartment: ").append(ticket.getRequesterDepartment());
        }
        if (ticket.getRequesterLocation() != null) {
            sb.append("\nLocation: ").append(ticket.getRequesterLocation());
        }
        return sb.toString();
    }

    private String generateImportedTicketNumber(SuperOpsTicket soTicket) {
        // Use SuperOps displayId if available (e.g. TKT-0001), otherwise generate one
        if (soTicket.getDisplayId() != null && !soTicket.getDisplayId().isBlank()) {
            return "SO-" + soTicket.getDisplayId();
        }
        String id = soTicket.getTicketId();
        return "SO-" + (id != null ? id.substring(0, Math.min(8, id.length())) : "UNK");
    }
}
