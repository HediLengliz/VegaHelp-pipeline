package com.vegaops.ticketservice.listener;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import com.vegaops.ticketservice.service.TicketService;

import java.util.UUID;

@Component
@RequiredArgsConstructor
@Slf4j
public class TicketComplianceListener {

    private final TicketService ticketService;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = "vegaops.compliance.events", groupId = "${spring.kafka.consumer.group-id:ticket-service}")
    public void listenComplianceEvent(String message) {
        log.info("Received compliance event: {}", message);
        try {
            JsonNode node = objectMapper.readTree(message);
            String entityType = node.path("entityType").asText();
            String entityId = node.path("entityId").asText();
            String action = node.path("action").asText();

            if ("TICKET".equals(entityType) && entityId != null && !entityId.isEmpty()) {
                log.info("Compliance violation filed for ticket: {}. Reopening ticket...", entityId);

                try {
                    UUID ticketId = UUID.fromString(entityId);
                    // Reopen the ticket
                    ticketService.reopenTicket(ticketId, "SYSTEM", "Compliance System");
                    log.info("Ticket {} reopened successfully due to compliance violation.", entityId);
                } catch (IllegalArgumentException e) {
                    log.error("Invalid ticket ID format in compliance event: {}", entityId);
                } catch (Exception e) {
                    log.error("Failed to reopen ticket {}: {}", entityId, e.getMessage());
                }
            }
        } catch (Exception e) {
            log.error("Failed to process compliance event message: {}", e.getMessage());
        }
    }
}
