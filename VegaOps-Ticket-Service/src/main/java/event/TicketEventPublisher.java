package event;
import com.fasterxml.jackson.databind.ObjectMapper;
import entity.Ticket;
import entity.TicketComment;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.actuate.audit.AuditEvent;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class TicketEventPublisher {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    private static final String TOPIC_TICKET_EVENTS = "vegaops.ticket.events";
    private static final String TOPIC_AUDIT_EVENTS = "vegaops.audit.events";

    @Async
    public void publishTicketCreated(Ticket ticket) {
        TicketEvent event = buildEvent("TICKET_CREATED", ticket);
        event.setDetails("Ticket created: " + ticket.getSubject());
        publish(TOPIC_TICKET_EVENTS, event);
        publishAuditEvent("TICKET_CREATED", ticket, null);
    }

    @Async
    public void publishTicketUpdated(Ticket ticket) {
        TicketEvent event = buildEvent("TICKET_UPDATED", ticket);
        publish(TOPIC_TICKET_EVENTS, event);
        publishAuditEvent("TICKET_UPDATED", ticket, null);
    }

    @Async
    public void publishTicketAssigned(Ticket ticket) {
        TicketEvent event = buildEvent("TICKET_ASSIGNED", ticket);
        event.setDetails("Assigned to: " + ticket.getAssigneeName());
        publish(TOPIC_TICKET_EVENTS, event);
        publishAuditEvent("TICKET_ASSIGNED", ticket, "Assigned to " + ticket.getAssigneeName());
    }

    @Async
    public void publishTicketEscalated(Ticket ticket) {
        TicketEvent event = buildEvent("TICKET_ESCALATED", ticket);
        event.setDetails("Escalated to level: " + ticket.getEscalationLevel());
        publish(TOPIC_TICKET_EVENTS, event);
        publishAuditEvent("TICKET_ESCALATED", ticket, "Escalated to " + ticket.getEscalatedTo());
    }

    @Async
    public void publishTicketResolved(Ticket ticket) {
        TicketEvent event = buildEvent("TICKET_RESOLVED", ticket);
        publish(TOPIC_TICKET_EVENTS, event);
        publishAuditEvent("TICKET_RESOLVED", ticket, null);
    }

    @Async
    public void publishTicketClosed(Ticket ticket) {
        TicketEvent event = buildEvent("TICKET_CLOSED", ticket);
        publish(TOPIC_TICKET_EVENTS, event);
        publishAuditEvent("TICKET_CLOSED", ticket, null);
    }

    @Async
    public void publishCommentAdded(Ticket ticket, TicketComment comment) {
        TicketEvent event = buildEvent("COMMENT_ADDED", ticket);
        event.setPerformedById(comment.getAuthorId());
        event.setPerformedByName(comment.getAuthorName());
        event.setDetails(comment.isPublic() ? "Public comment added" : "Internal note added");
        publish(TOPIC_TICKET_EVENTS, event);
    }

    @Async
    public void publishSlaBreached(Ticket ticket, String breachType) {
        TicketEvent event = buildEvent("SLA_BREACHED", ticket);
        event.setDetails("SLA " + breachType + " breached");
        publish(TOPIC_TICKET_EVENTS, event);
        publishAuditEvent("SLA_BREACHED", ticket, breachType + " SLA breached");
    }

    // HELPER METHODS
    // Build TicketEvent from Ticket
    private TicketEvent buildEvent(String eventType, Ticket ticket) {
        return TicketEvent.builder()
                .eventType(eventType)
                .ticketId(ticket.getId().toString())
                .ticketNumber(ticket.getTicketNumber())
                .subject(ticket.getSubject())
                .status(ticket.getStatus().name())
                .priority(ticket.getPriority().name())
                .category(ticket.getCategory().name())
                .requesterId(ticket.getRequesterId())
                .requesterName(ticket.getRequesterName())
                .assigneeId(ticket.getAssigneeId())
                .assigneeName(ticket.getAssigneeName())
                .performedById(ticket.getUpdatedBy())
                .build();
    }

    private void publish(String topic, TicketEvent event) {
        try {
            String json = objectMapper.writeValueAsString(event);
            kafkaTemplate.send(topic, event.getTicketNumber(), json);
            log.debug("Published event to {}: {}", topic, event.getEventType());
        } catch (Exception e) {
            log.error("Failed to publish event: {}", e.getMessage());
        }
    }

    private void publishAuditEvent(String action, Ticket ticket, String details) {
        try {
            AuditEvent auditEvent = AuditEvent.builder()
                    .service("ticket-service")
                    .action(action)
                    .entityType("TICKET")
                    .entityId(ticket.getId().toString())
                    .entityName(ticket.getTicketNumber())
                    .userId(ticket.getUpdatedBy() != null ? ticket.getUpdatedBy() : ticket.getCreatedBy())
                    .details(details != null ? details : ticket.getSubject())
                    .build();

            String json = objectMapper.writeValueAsString(auditEvent);
            kafkaTemplate.send(TOPIC_AUDIT_EVENTS, ticket.getTicketNumber(), json);
        } catch (Exception e) {
            log.error("Failed to publish audit event: {}", e.getMessage());
        }
    }

    @Data
    @Builder
    private static class AuditEvent {
        private String service;
        private String action;
        private String entityType;
        private String entityId;
        private String entityName;
        private String userId;
        private String details;
        @Builder.Default
        private String timestamp = java.time.LocalDateTime.now().toString();
    }
}
