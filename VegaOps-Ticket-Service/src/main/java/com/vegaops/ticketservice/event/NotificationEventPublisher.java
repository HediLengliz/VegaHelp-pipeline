package com.vegaops.ticketservice.event;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.ticketservice.entity.Ticket;
import com.vegaops.ticketservice.entity.TicketComment;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class NotificationEventPublisher {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    private static final String TOPIC_NOTIFICATION_EVENTS = "notification-events";
    private static final String TOPIC_TICKET_EVENTS = "ticket-events";

    // Notify user when ticket is created
    @Async
    public void notifyTicketCreated(Ticket ticket) {
        try {
            NotificationEvent event = NotificationEvent.builder()
                    .type("EMAIL")
                    .recipient(ticket.getRequesterEmail())
                    .subject("Ticket Created: #" + ticket.getTicketNumber())
                    .content(buildTicketCreatedContent(ticket))
                    .eventType("TICKET_CREATED")
                    .eventSource("ticket-service")
                    .userId(ticket.getRequesterId())
                    .referenceId(ticket.getTicketNumber())
                    .referenceType("TICKET")
                    .templateName("ticket-created-email")
                    .templateData(buildTicketTemplateData(ticket))
                    .build();

            publish(TOPIC_NOTIFICATION_EVENTS, event);
            publish(TOPIC_TICKET_EVENTS, event);
        } catch (Exception e) {
            log.error("Failed to send ticket created notification: {}", e.getMessage(), e);
        }
    }

    // Notify agent when ticket is assigned
    @Async
    public void notifyTicketAssigned(Ticket ticket) {
        if (ticket.getAssigneeEmail() == null) {
            return;
        }

        try {
            NotificationEvent event = NotificationEvent.builder()
                    .type("EMAIL")
                    .recipient(ticket.getAssigneeEmail())
                    .subject("Ticket Assigned to You: #" + ticket.getTicketNumber())
                    .content(buildTicketAssignedContent(ticket))
                    .eventType("TICKET_ASSIGNED")
                    .eventSource("ticket-service")
                    .userId(ticket.getAssigneeId())
                    .referenceId(ticket.getTicketNumber())
                    .referenceType("TICKET")
                    .templateName("ticket-assigned-email")
                    .templateData(buildTicketTemplateData(ticket))
                    .build();

            publish(TOPIC_NOTIFICATION_EVENTS, event);
            publish(TOPIC_TICKET_EVENTS, event);
        } catch (Exception e) {
            log.error("Failed to send ticket assigned notification: {}", e.getMessage(), e);
        }
    }

    // Notify user when ticket is updated
    @Async
    public void notifyTicketUpdated(Ticket ticket, String updateDetails) {
        try {
            NotificationEvent event = NotificationEvent.builder()
                    .type("EMAIL")
                    .recipient(ticket.getRequesterEmail())
                    .subject("Ticket Updated: #" + ticket.getTicketNumber())
                    .content(buildTicketUpdatedContent(ticket, updateDetails))
                    .eventType("TICKET_UPDATED")
                    .eventSource("ticket-service")
                    .userId(ticket.getRequesterId())
                    .referenceId(ticket.getTicketNumber())
                    .referenceType("TICKET")
                    .templateName("ticket-updated-email")
                    .templateData(buildTicketTemplateData(ticket))
                    .build();

            publish(TOPIC_NOTIFICATION_EVENTS, event);
            publish(TOPIC_TICKET_EVENTS, event);
        } catch (Exception e) {
            log.error("Failed to send ticket updated notification: {}", e.getMessage(), e);
        }
    }

    // Notify user when ticket is resolved
    @Async
    public void notifyTicketResolved(Ticket ticket) {
        try {
            NotificationEvent event = NotificationEvent.builder()
                    .type("EMAIL")
                    .recipient(ticket.getRequesterEmail())
                    .subject("Ticket Resolved: #" + ticket.getTicketNumber())
                    .content(buildTicketResolvedContent(ticket))
                    .eventType("TICKET_RESOLVED")
                    .eventSource("ticket-service")
                    .userId(ticket.getRequesterId())
                    .referenceId(ticket.getTicketNumber())
                    .referenceType("TICKET")
                    .templateName("ticket-resolved-email")
                    .templateData(buildTicketTemplateData(ticket))
                    .build();

            publish(TOPIC_NOTIFICATION_EVENTS, event);
            publish(TOPIC_TICKET_EVENTS, event);
        } catch (Exception e) {
            log.error("Failed to send ticket resolved notification: {}", e.getMessage(), e);
        }
    }

    // Notify user when ticket is closed
    @Async
    public void notifyTicketClosed(Ticket ticket) {
        try {
            NotificationEvent event = NotificationEvent.builder()
                    .type("EMAIL")
                    .recipient(ticket.getRequesterEmail())
                    .subject("Ticket Closed: #" + ticket.getTicketNumber())
                    .content(buildTicketClosedContent(ticket))
                    .eventType("TICKET_CLOSED")
                    .eventSource("ticket-service")
                    .userId(ticket.getRequesterId())
                    .referenceId(ticket.getTicketNumber())
                    .referenceType("TICKET")
                    .templateName("ticket-closed-email")
                    .templateData(buildTicketTemplateData(ticket))
                    .build();

            publish(TOPIC_NOTIFICATION_EVENTS, event);
            publish(TOPIC_TICKET_EVENTS, event);
        } catch (Exception e) {
            log.error("Failed to send ticket closed notification: {}", e.getMessage(), e);
        }
    }

    // Notify when comment is added
    @Async
    public void notifyCommentAdded(Ticket ticket, TicketComment comment) {
        // Notify requester if comment is from agent
        if (!comment.getAuthorId().equals(ticket.getRequesterId()) && comment.isPublic()) {
            try {
                NotificationEvent event = NotificationEvent.builder()
                        .type("EMAIL")
                        .recipient(ticket.getRequesterEmail())
                        .subject("New Comment on Ticket: #" + ticket.getTicketNumber())
                        .content(buildCommentAddedContent(ticket, comment))
                        .eventType("COMMENT_ADDED")
                        .eventSource("ticket-service")
                        .userId(ticket.getRequesterId())
                        .referenceId(ticket.getTicketNumber())
                        .referenceType("COMMENT")
                        .templateName("comment-added-email")
                        .templateData(buildCommentTemplateData(ticket, comment))
                        .build();

                publish(TOPIC_NOTIFICATION_EVENTS, event);
                publish(TOPIC_TICKET_EVENTS, event);
            } catch (Exception e) {
                log.error("Failed to send comment notification to requester: {}", e.getMessage(), e);
            }
        }

        // Notify assignee if comment is from requester
        if (!comment.getAuthorId().equals(ticket.getAssigneeId()) &&
                ticket.getAssigneeEmail() != null && comment.isPublic()) {
            try {
                NotificationEvent event = NotificationEvent.builder()
                        .type("EMAIL")
                        .recipient(ticket.getAssigneeEmail())
                        .subject("New Comment on Ticket: #" + ticket.getTicketNumber())
                        .content(buildCommentAddedContent(ticket, comment))
                        .eventType("COMMENT_ADDED")
                        .eventSource("ticket-service")
                        .userId(ticket.getAssigneeId())
                        .referenceId(ticket.getTicketNumber())
                        .referenceType("COMMENT")
                        .templateName("comment-added-email")
                        .templateData(buildCommentTemplateData(ticket, comment))
                        .build();

                publish(TOPIC_NOTIFICATION_EVENTS, event);
                publish(TOPIC_TICKET_EVENTS, event);
            } catch (Exception e) {
                log.error("Failed to send comment notification to assignee: {}", e.getMessage(), e);
            }
        }
    }

    // Notify when SLA is breached
    @Async
    public void notifySlaBreached(Ticket ticket, String breachType) {
        // Notify assignee
        if (ticket.getAssigneeEmail() != null) {
            try {
                NotificationEvent event = NotificationEvent.builder()
                        .type("EMAIL")
                        .recipient(ticket.getAssigneeEmail())
                        .subject("SLA Breach Alert: #" + ticket.getTicketNumber())
                        .content(buildSlaBreachContent(ticket, breachType))
                        .eventType("SLA_BREACHED")
                        .eventSource("ticket-service")
                        .userId(ticket.getAssigneeId())
                        .referenceId(ticket.getTicketNumber())
                        .referenceType("TICKET")
                        .templateName("sla-breach-email")
                        .templateData(buildTicketTemplateData(ticket))
                        .build();

                publish(TOPIC_NOTIFICATION_EVENTS, event);
            } catch (Exception e) {
                log.error("Failed to send SLA breach notification: {}", e.getMessage(), e);
            }
        }
    }

    // Content builders

    private String buildTicketCreatedContent(Ticket ticket) {
        return String.format("Your ticket #%s has been created. Subject: %s. We'll get back to you soon.",
                ticket.getTicketNumber(), ticket.getSubject());
    }

    private String buildTicketAssignedContent(Ticket ticket) {
        return String.format("Ticket #%s has been assigned to you. Subject: %s",
                ticket.getTicketNumber(), ticket.getSubject());
    }

    private String buildTicketUpdatedContent(Ticket ticket, String details) {
        return String.format("Ticket #%s has been updated. %s",
                ticket.getTicketNumber(), details);
    }

    private String buildTicketResolvedContent(Ticket ticket) {
        return String.format("Ticket #%s has been resolved. Resolution: %s",
                ticket.getTicketNumber(), ticket.getResolution());
    }

    private String buildTicketClosedContent(Ticket ticket) {
        return String.format("Ticket #%s has been closed. Thank you for using VegaOps support.",
                ticket.getTicketNumber());
    }

    private String buildCommentAddedContent(Ticket ticket, TicketComment comment) {
        return String.format("New comment on ticket #%s by %s: %s",
                ticket.getTicketNumber(), comment.getAuthorName(),
                comment.getContent().substring(0, Math.min(100, comment.getContent().length())) + "...");
    }

    private String buildSlaBreachContent(Ticket ticket, String breachType) {
        return String.format("SLA %s breach for ticket #%s. Immediate action required.",
                breachType, ticket.getTicketNumber());
    }

    // Template data builders

    private Map<String, Object> buildTicketTemplateData(Ticket ticket) {
        Map<String, Object> data = new HashMap<>();
        data.put("ticketNumber", ticket.getTicketNumber());
        data.put("ticketId", ticket.getId().toString());
        data.put("subject", ticket.getSubject());
        data.put("description", ticket.getDescription());
        data.put("status", ticket.getStatus().name());
        data.put("priority", ticket.getPriority().name());
        data.put("category", ticket.getCategory().name());
        data.put("requesterName", ticket.getRequesterName());
        data.put("assigneeName", ticket.getAssigneeName());
        data.put("ticketUrl", "http://localhost:3000/tickets/" + ticket.getTicketNumber());
        return data;
    }

    private Map<String, Object> buildCommentTemplateData(Ticket ticket, TicketComment comment) {
        Map<String, Object> data = buildTicketTemplateData(ticket);
        data.put("commentBody", comment.getContent());
        data.put("commentAuthor", comment.getAuthorName());
        data.put("commentDate", comment.getCreatedAt().toString());
        return data;
    }

    // Publish to Kafka

    private void publish(String topic, NotificationEvent event) {
        try {
            String json = objectMapper.writeValueAsString(event);
            kafkaTemplate.send(topic, event.getReferenceId(), json);
            log.debug("Published notification event to {}: {}", topic, event.getEventType());
        } catch (Exception e) {
            log.error("Failed to publish notification event: {}", e.getMessage(), e);
        }
    }

    // Notification Event DTO

    @Data
    @Builder
    private static class NotificationEvent {
        private String type; // EMAIL, SMS, PUSH
        private String recipient;
        private String subject;
        private String content;
        private String eventType;
        private String eventSource;
        private String userId;
        private String referenceId;
        private String referenceType;
        private String templateName;
        private Map<String, Object> templateData;
    }
}
