package com.vegaops.ticketservice.service;
import com.vegaops.ticketservice.dto.response.SlaResponse;
import com.vegaops.ticketservice.entity.SlaPolicy;
import com.vegaops.ticketservice.entity.Ticket;
import com.vegaops.ticketservice.entity.enums.TicketPriority;
import com.vegaops.ticketservice.exception.TicketNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.vegaops.ticketservice.repository.*;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class SlaService {
    private final TicketRepository ticketRepository;
    private final SlaPolicyRepository slaPolicyRepository;


    //Get SLA status for a ticket
    @Transactional(readOnly = true)
    public SlaResponse getSlaStatus(UUID ticketId) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new TicketNotFoundException("Ticket not found: " + ticketId));
        return calculateSlaResponse(ticket);
    }

    //Get SLA status by ticket number
    @Transactional(readOnly = true)
    public SlaResponse getSlaStatusByTicketNumber(String ticketNumber) {
        Ticket ticket = ticketRepository.findByTicketNumber(ticketNumber)
                .orElseThrow(() -> new TicketNotFoundException("Ticket not found: " + ticketNumber));
        return calculateSlaResponse(ticket);
    }

    //Get all SLA policies
    @Transactional(readOnly = true)
    public List<SlaPolicy> getAllPolicies() {
        return slaPolicyRepository.findAll();
    }


    //Get enabled SLA policies
    @Transactional(readOnly = true)
    public List<SlaPolicy> getEnabledPolicies() {
        return slaPolicyRepository.findByEnabledTrue();
    }


    //Get SLA policy by priority
    @Transactional(readOnly = true)
    public SlaPolicy getPolicyByPriority(TicketPriority priority) {
        return slaPolicyRepository.findByPriorityAndEnabledTrue(priority)
                .orElse(null);
    }

    //Create SLA policy
    public SlaPolicy createPolicy(SlaPolicy policy) {
        log.info("Creating SLA policy: {}", policy.getName());
        return slaPolicyRepository.save(policy);
    }

    // Update SLA policy
    public SlaPolicy updatePolicy(UUID id, SlaPolicy updated) {
        SlaPolicy existing = slaPolicyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("SLA Policy not found: " + id));

        existing.setName(updated.getName());
        existing.setDescription(updated.getDescription());
        existing.setResponseTimeMinutes(updated.getResponseTimeMinutes());
        existing.setResolutionTimeMinutes(updated.getResolutionTimeMinutes());
        existing.setEscalationTimeMinutes(updated.getEscalationTimeMinutes());
        existing.setBusinessHoursOnly(updated.isBusinessHoursOnly());
        existing.setEnabled(updated.isEnabled());

        return slaPolicyRepository.save(existing);
    }

    //Delete SLA policy
    public void deletePolicy(UUID id) {
        slaPolicyRepository.deleteById(id);
    }

    //Check and update SLA breaches (called by scheduler)
    public void checkSlaBreaches() {
        LocalDateTime now = LocalDateTime.now();

        // Check response SLA breaches
        List<Ticket> responseBreaches = ticketRepository.findTicketsBreachingResponseSla(now);
        if (!responseBreaches.isEmpty()) {
            log.warn("Found {} tickets breaching response SLA", responseBreaches.size());
            List<UUID> ids = responseBreaches.stream().map(Ticket::getId).toList();
            ticketRepository.markResponseSlaBreached(ids);
        }

        // Check resolution SLA breaches
        List<Ticket> resolutionBreaches = ticketRepository.findTicketsBreachingResolutionSla(now);
        if (!resolutionBreaches.isEmpty()) {
            log.warn("Found {} tickets breaching resolution SLA", resolutionBreaches.size());
            List<UUID> ids = resolutionBreaches.stream().map(Ticket::getId).toList();
            ticketRepository.markResolutionSlaBreached(ids);
        }
    }

    // HELPER METHODS
    // Calculate SLA response for a ticket
    private SlaResponse calculateSlaResponse(Ticket ticket) {
        LocalDateTime now = LocalDateTime.now();

        // Response status
        String responseStatus;
        long responseRemaining = 0;
        long actualResponseTime = 0;

        if (ticket.getFirstResponseAt() != null) {
            responseStatus = "MET";
            actualResponseTime = Duration.between(ticket.getCreatedAt(), ticket.getFirstResponseAt()).toMinutes();
        } else if (ticket.isSlaResponseBreached()) {
            responseStatus = "BREACHED";
        } else if (ticket.getSlaResponseDeadline() != null) {
            responseRemaining = Duration.between(now, ticket.getSlaResponseDeadline()).toMinutes();
            if (responseRemaining <= 0) {
                responseStatus = "BREACHED";
            } else if (responseRemaining <= 60) { // 1 hour
                responseStatus = "AT_RISK";
            } else {
                responseStatus = "ON_TRACK";
            }
        } else {
            responseStatus = "NO_SLA";
        }

        // Resolution status
        String resolutionStatus;
        long resolutionRemaining = 0;
        long actualResolutionTime = 0;

        if (ticket.getResolvedAt() != null) {
            resolutionStatus = "MET";
            actualResolutionTime = Duration.between(ticket.getCreatedAt(), ticket.getResolvedAt()).toMinutes();
        } else if (ticket.isSlaResolutionBreached()) {
            resolutionStatus = "BREACHED";
        } else if (ticket.getSlaResolutionDeadline() != null) {
            resolutionRemaining = Duration.between(now, ticket.getSlaResolutionDeadline()).toMinutes();
            if (resolutionRemaining <= 0) {
                resolutionStatus = "BREACHED";
            } else if (resolutionRemaining <= 120) { // 2 hours
                resolutionStatus = "AT_RISK";
            } else {
                resolutionStatus = "ON_TRACK";
            }
        } else {
            resolutionStatus = "NO_SLA";
        }

        return SlaResponse.builder()
                .ticketNumber(ticket.getTicketNumber())
                .priority(ticket.getPriority().name())
                .responseDeadline(ticket.getSlaResponseDeadline())
                .resolutionDeadline(ticket.getSlaResolutionDeadline())
                .responseBreached(ticket.isSlaResponseBreached())
                .resolutionBreached(ticket.isSlaResolutionBreached())
                .responseRemainingMinutes(Math.max(0, responseRemaining))
                .resolutionRemainingMinutes(Math.max(0, resolutionRemaining))
                .responseStatus(responseStatus)
                .resolutionStatus(resolutionStatus)
                .firstResponseAt(ticket.getFirstResponseAt())
                .resolvedAt(ticket.getResolvedAt())
                .actualResponseTimeMinutes(actualResponseTime)
                .actualResolutionTimeMinutes(actualResolutionTime)
                .build();
    }
}
