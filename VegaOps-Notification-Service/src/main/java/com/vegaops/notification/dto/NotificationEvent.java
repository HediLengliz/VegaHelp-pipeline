package com.vegaops.notification.dto;

import com.vegaops.notification.entity.enums.NotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationEvent {

    private NotificationType type;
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
    private LocalDateTime scheduledFor;

    // Additional metadata
    private Map<String, String> metadata;
}
