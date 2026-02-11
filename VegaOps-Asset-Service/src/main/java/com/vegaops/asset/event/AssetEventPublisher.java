package com.vegaops.asset.event;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.asset.entity.Asset;
import com.vegaops.asset.entity.BitlockerKey;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class AssetEventPublisher {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    private static final String TOPIC_ASSET_EVENTS = "vegaops.asset.events";
    private static final String TOPIC_AUDIT_EVENTS = "vegaops.audit.events";

    @Async
    public void publishAssetCreated(Asset asset) {
        publishAssetEvent("ASSET_CREATED", asset, "Asset created: " + asset.getAssetTag());
    }

    @Async
    public void publishAssetUpdated(Asset asset) {
        publishAssetEvent("ASSET_UPDATED", asset, "Asset updated: " + asset.getAssetTag());
    }

    @Async
    public void publishAssetAssigned(Asset asset) {
        publishAssetEvent("ASSET_ASSIGNED", asset, "Asset assigned to " + asset.getAssignedUserName());
    }

    @Async
    public void publishAssetUnassigned(Asset asset, String previousUser) {
        publishAssetEvent("ASSET_UNASSIGNED", asset, "Asset unassigned from " + previousUser);
    }

    @Async
    public void publishAssetDeleted(Asset asset) {
        publishAssetEvent("ASSET_DELETED", asset, "Asset deleted: " + asset.getAssetTag());
    }

    @Async
    public void publishAssetStatusChanged(Asset asset, String oldStatus, String newStatus) {
        publishAssetEvent("ASSET_STATUS_CHANGED", asset,
                String.format("Status changed: %s -> %s", oldStatus, newStatus));
    }

    @Async
    public void publishBitlockerKeyStored(BitlockerKey key, String userName) {
        try {
            Map<String, Object> event = new HashMap<>();
            event.put("eventType", "BITLOCKER_KEY_STORED");
            event.put("assetId", key.getAssetId().toString());
            event.put("assetTag", key.getAssetTag());
            event.put("hostname", key.getHostname());
            event.put("recoveryKeyId", key.getRecoveryKeyId());
            event.put("storedBy", userName);
            event.put("timestamp", LocalDateTime.now().toString());

            String json = objectMapper.writeValueAsString(event);
            kafkaTemplate.send(TOPIC_ASSET_EVENTS, key.getAssetTag(), json);

            // Audit event
            publishAuditEvent("BITLOCKER_KEY_STORED", "BITLOCKER_KEY", key.getId().toString(),
                    key.getAssetTag(), key.getBackedUpBy(), "BitLocker key stored for " + key.getHostname(), "MEDIUM");

        } catch (Exception e) {
            log.error("Failed to publish BitLocker key stored event: {}", e.getMessage());
        }
    }

    @Async
    public void publishBitlockerKeyAccessed(BitlockerKey key, String userId, String userName, String reason) {
        try {
            Map<String, Object> event = new HashMap<>();
            event.put("eventType", "BITLOCKER_KEY_ACCESSED");
            event.put("assetId", key.getAssetId().toString());
            event.put("assetTag", key.getAssetTag());
            event.put("hostname", key.getHostname());
            event.put("recoveryKeyId", key.getRecoveryKeyId());
            event.put("accessedById", userId);
            event.put("accessedByName", userName);
            event.put("reason", reason);
            event.put("accessCount", key.getAccessCount());
            event.put("timestamp", LocalDateTime.now().toString());

            String json = objectMapper.writeValueAsString(event);
            kafkaTemplate.send(TOPIC_ASSET_EVENTS, key.getAssetTag(), json);

            // HIGH severity audit event for key access
            publishAuditEvent("BITLOCKER_KEY_RETRIEVED", "BITLOCKER_KEY", key.getId().toString(),
                    key.getAssetTag(), userId,
                    String.format("BitLocker key retrieved for %s - Reason: %s", key.getHostname(), reason),
                    "HIGH");

        } catch (Exception e) {
            log.error("Failed to publish BitLocker key accessed event: {}", e.getMessage());
        }
    }

    @Async
    public void publishBitlockerADKeyAccessed(String computerName, String userId, String userName, String reason) {
        try {
            Map<String, Object> event = new HashMap<>();
            event.put("eventType", "BITLOCKER_AD_KEY_ACCESSED");
            event.put("hostname", computerName);
            event.put("accessedById", userId);
            event.put("accessedByName", userName);
            event.put("reason", reason);
            event.put("source", "ACTIVE_DIRECTORY");
            event.put("timestamp", LocalDateTime.now().toString());

            String json = objectMapper.writeValueAsString(event);
            kafkaTemplate.send(TOPIC_ASSET_EVENTS, computerName, json);

            publishAuditEvent("BITLOCKER_AD_KEY_RETRIEVED", "BITLOCKER_KEY", computerName,
                    computerName, userId,
                    String.format("BitLocker key retrieved from AD for %s - Reason: %s", computerName, reason),
                    "HIGH");

        } catch (Exception e) {
            log.error("Failed to publish BitLocker AD key accessed event: {}", e.getMessage());
        }
    }

    // ═══════════════════════════════════════════════════════════════════
    // HELPER METHODS
    // ═══════════════════════════════════════════════════════════════════

    private void publishAssetEvent(String eventType, Asset asset, String details) {
        try {
            Map<String, Object> event = new HashMap<>();
            event.put("eventType", eventType);
            event.put("assetId", asset.getId().toString());
            event.put("assetTag", asset.getAssetTag());
            event.put("hostname", asset.getHostname());
            event.put("serialNumber", asset.getSerialNumber());
            event.put("assetType", asset.getAssetType().name());
            event.put("status", asset.getStatus().name());
            event.put("assignedUserId", asset.getAssignedUserId());
            event.put("assignedUserName", asset.getAssignedUserName());
            event.put("department", asset.getDepartment());
            event.put("location", asset.getLocation());
            event.put("details", details);
            event.put("timestamp", LocalDateTime.now().toString());

            String json = objectMapper.writeValueAsString(event);
            kafkaTemplate.send(TOPIC_ASSET_EVENTS, asset.getAssetTag(), json);

            log.debug("Published event to {}: {} for {}", TOPIC_ASSET_EVENTS, eventType, asset.getAssetTag());

            // Also publish audit event
            String userId = asset.getUpdatedBy() != null ? asset.getUpdatedBy() : asset.getCreatedBy();
            publishAuditEvent(eventType, "ASSET", asset.getId().toString(), asset.getAssetTag(), userId, details, "LOW");

        } catch (Exception e) {
            log.error("Failed to publish asset event: {}", e.getMessage());
        }
    }

    private void publishAuditEvent(String action, String entityType, String entityId,
                                   String entityName, String userId, String details, String severity) {
        try {
            Map<String, Object> auditEvent = new HashMap<>();
            auditEvent.put("service", "asset-service");
            auditEvent.put("action", action);
            auditEvent.put("entityType", entityType);
            auditEvent.put("entityId", entityId);
            auditEvent.put("entityName", entityName);
            auditEvent.put("userId", userId);
            auditEvent.put("details", details);
            auditEvent.put("severity", severity);
            auditEvent.put("timestamp", LocalDateTime.now().toString());

            String json = objectMapper.writeValueAsString(auditEvent);
            kafkaTemplate.send(TOPIC_AUDIT_EVENTS, entityName, json);

        } catch (Exception e) {
            log.error("Failed to publish audit event: {}", e.getMessage());
        }
    }
}