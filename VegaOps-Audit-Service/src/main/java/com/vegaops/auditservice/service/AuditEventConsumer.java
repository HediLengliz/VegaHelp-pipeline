package com.vegaops.auditservice.service;
import com.vegaops.auditservice.dto.request.CreateAuditRequest;
import com.vegaops.auditservice.entity.enums.AuditAction;
import com.vegaops.auditservice.entity.enums.AuditSeverity;
import com.vegaops.auditservice.entity.enums.EntityType;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditEventConsumer {
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = {"vegaops.audit.events", "audit-events"}, groupId = "audit-service")
    public void consumeAuditEvent(String message) {
        try {
            log.debug("Received audit event: {}", message);

            Map<String, Object> event = objectMapper.readValue(message, Map.class);

            CreateAuditRequest request = new CreateAuditRequest();
            request.setAction(AuditAction.valueOf((String) event.get("action")));
            request.setEntityType(EntityType.valueOf((String) event.getOrDefault("entityType", "USER")));
            request.setEntityId((String) event.get("entityId"));
            request.setUserId((String) event.get("userId"));
            request.setUserName((String) event.getOrDefault("userName", "System"));
            request.setServiceName((String) event.get("service"));
            request.setDescription((String) event.get("details"));
            request.setSeverity(AuditSeverity.valueOf((String) event.getOrDefault("severity", "LOW")));
            request.setSuccess((Boolean) event.getOrDefault("success", true));
            request.setCorrelationId((String) event.get("correlationId"));

            auditService.createAudit(request);

        } catch (Exception e) {
            log.error("Failed to process audit event: {}", e.getMessage(), e);
        }
    }

    @KafkaListener(topics = {"vegaops.ticket.events", "ticket-events"}, groupId = "audit-service")
    public void consumeTicketEvent(String message) {
        try {
            log.debug("Received ticket event: {}", message);

            Map<String, Object> event = objectMapper.readValue(message, Map.class);

            String eventType = (String) event.get("eventType");
            AuditAction action = mapTicketEventToAction(eventType);

            if (action != null) {
                CreateAuditRequest request = new CreateAuditRequest();
                request.setAction(action);
                request.setEntityType(EntityType.TICKET);
                request.setEntityId((String) event.get("ticketId"));
                request.setEntityName((String) event.get("ticketNumber"));
                request.setUserId((String) event.getOrDefault("userId", "system"));
                request.setUserName((String) event.getOrDefault("userName", "System"));
                request.setServiceName("ticket-service");
                request.setDescription(String.format("Ticket %s: %s",
                        event.get("ticketNumber"), event.get("subject")));
                request.setSeverity(AuditSeverity.LOW);
                request.setSuccess(true);

                auditService.createAudit(request);
            }

        } catch (Exception e) {
            log.error("Failed to process ticket event: {}", e.getMessage(), e);
        }
    }

    @KafkaListener(topics = {"vegaops.identity.events", "identity-events"}, groupId = "audit-service")
    public void consumeIdentityEvent(String message) {
        try {
            log.debug("Received identity event: {}", message);

            Map<String, Object> event = objectMapper.readValue(message, Map.class);

            String eventType = (String) event.get("eventType");
            AuditAction action = mapIdentityEventToAction(eventType);

            if (action != null) {
                CreateAuditRequest request = new CreateAuditRequest();
                request.setAction(action);
                request.setEntityType(EntityType.USER);
                request.setEntityId((String) event.get("targetUserId"));
                request.setEntityName((String) event.get("targetUserName"));
                request.setUserId((String) event.get("performedBy"));
                request.setUserName((String) event.get("performedByName"));
                request.setServiceName("identity-service");
                request.setDescription((String) event.get("details"));
                request.setSeverity(AuditSeverity.MEDIUM);
                request.setSuccess((Boolean) event.getOrDefault("success", true));
                request.setIpAddress((String) event.get("ipAddress"));

                auditService.createAudit(request);
            }

        } catch (Exception e) {
            log.error("Failed to process identity event: {}", e.getMessage(), e);
        }
    }

    private AuditAction mapTicketEventToAction(String eventType) {
        return switch (eventType) {
            case "TICKET_CREATED" -> AuditAction.TICKET_CREATED;
            case "TICKET_UPDATED" -> AuditAction.TICKET_UPDATED;
            case "TICKET_ASSIGNED" -> AuditAction.TICKET_ASSIGNED;
            case "TICKET_RESOLVED" -> AuditAction.TICKET_RESOLVED;
            case "TICKET_CLOSED" -> AuditAction.TICKET_CLOSED;
            case "COMMENT_ADDED" -> AuditAction.TICKET_COMMENT_ADDED;
            default -> null;
        };
    }

    private AuditAction mapIdentityEventToAction(String eventType) {
        return switch (eventType) {
            case "AD_UNLOCK", "ACCOUNT_UNLOCKED" -> AuditAction.AD_ACCOUNT_UNLOCK;
            case "PASSWORD_RESET" -> AuditAction.PASSWORD_RESET;
            case "MFA_RESET" -> AuditAction.MFA_RESET;
            case "SESSION_TERMINATE", "SESSION_TERMINATED" -> AuditAction.SESSION_TERMINATE;
            default -> null;
        };
    }

    @KafkaListener(topics = {"vegaops.asset.events", "asset-events"}, groupId = "audit-service")
    public void consumeAssetEvent(String message) {
        try {
            log.debug("Received asset event: {}", message);

            Map<String, Object> event = objectMapper.readValue(message, Map.class);

            String eventType = (String) event.get("eventType");
            AuditAction action = mapAssetEventToAction(eventType);

            if (action != null) {
                CreateAuditRequest request = new CreateAuditRequest();
                request.setAction(action);
                request.setEntityType(EntityType.ASSET);
                request.setEntityId((String) event.get("assetId"));
                request.setEntityName((String) event.get("assetTag"));
                request.setUserId((String) event.getOrDefault("userId", "system"));
                request.setUserName((String) event.getOrDefault("userName", "System"));
                request.setServiceName("asset-service");
                request.setDescription(String.format("Asset %s: %s",
                        event.get("assetTag"), event.get("description")));
                request.setSeverity(AuditSeverity.LOW);
                request.setSuccess(true);

                auditService.createAudit(request);
            }

        } catch (Exception e) {
            log.error("Failed to process asset event: {}", e.getMessage(), e);
        }
    }

    private AuditAction mapAssetEventToAction(String eventType) {
        return switch (eventType) {
            case "ASSET_CREATED" -> AuditAction.ASSET_CREATED;
            case "ASSET_UPDATED" -> AuditAction.ASSET_UPDATED;
            case "ASSET_ASSIGNED" -> AuditAction.ASSET_ASSIGNED;
            case "ASSET_DECOMMISSIONED" -> AuditAction.ASSET_DECOMMISSIONED;
            case "ASSET_MAINTENANCE" -> AuditAction.ASSET_MAINTENANCE;
            default -> null;
        };
    }
}
