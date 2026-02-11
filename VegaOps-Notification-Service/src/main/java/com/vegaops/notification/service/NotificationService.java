package com.vegaops.notification.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.notification.dto.NotificationEvent;
import com.vegaops.notification.dto.NotificationResponse;
import com.vegaops.notification.entity.Notification;
import com.vegaops.notification.entity.enums.NotificationStatus;
import com.vegaops.notification.entity.enums.NotificationType;
import com.vegaops.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final EmailService emailService;
    private final ObjectProvider<SmsSender> smsSenderProvider;
    private final PushNotificationService pushNotificationService;
    private final ObjectMapper objectMapper;

    private SmsSender smsSender() {
        return smsSenderProvider.getIfAvailable(NoopSmsSender::new);
    }

    // Process incoming notification event
    @Transactional
    public void processNotificationEvent(NotificationEvent event) {
        log.info("Processing notification event: type={}, recipient={}", event.getType(), event.getRecipient());

        try {
            // Create notification record
            Notification notification = createNotificationFromEvent(event);
            notification = notificationRepository.save(notification);

            // Send notification based on type
            sendNotification(notification);

        } catch (Exception e) {
            log.error("Error processing notification event: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to process notification event", e);
        }
    }

    // Send notification based on type
    private void sendNotification(Notification notification) {
        try {
            switch (notification.getType()) {
                case EMAIL -> sendEmailNotificationInternal(notification);
                case SMS -> sendSmsNotificationInternal(notification);
                case PUSH -> sendPushNotificationInternal(notification);
                case IN_APP -> saveInAppNotification(notification);
                default -> log.warn("Unknown notification type: {}", notification.getType());
            }
        } catch (Exception e) {
            handleNotificationFailure(notification, e);
        }
    }

    // Send email notification
    public void sendEmailNotification(NotificationEvent event) {
        try {
            Notification notification = createNotificationFromEvent(event);
            notification.setType(NotificationType.EMAIL);
            notification = notificationRepository.save(notification);

            sendEmailNotificationInternal(notification);

        } catch (Exception e) {
            log.error("Error sending email notification: {}", e.getMessage(), e);
        }
    }

    private void sendEmailNotificationInternal(Notification notification) {
        try {
            log.info("Sending email to: {}", notification.getRecipient());

            if (notification.getTemplateName() != null) {
                emailService.sendTemplatedEmail(
                        notification.getRecipient(),
                        notification.getSubject(),
                        notification.getTemplateName(),
                        parseTemplateData(notification.getTemplateData())
                );
            } else {
                emailService.sendSimpleEmail(
                        notification.getRecipient(),
                        notification.getSubject(),
                        notification.getContent()
                );
            }

            markNotificationAsSent(notification);
            log.info("Email sent successfully to: {}", notification.getRecipient());

        } catch (Exception e) {
            handleNotificationFailure(notification, e);
            throw e;
        }
    }

    // Send SMS notification
    public void sendSmsNotification(NotificationEvent event) {
        try {
            Notification notification = createNotificationFromEvent(event);
            notification.setType(NotificationType.SMS);
            notification = notificationRepository.save(notification);

            sendSmsNotificationInternal(notification);

        } catch (Exception e) {
            log.error("Error sending SMS notification: {}", e.getMessage(), e);
        }
    }

    private void sendSmsNotificationInternal(Notification notification) {
        try {
            log.info("Sending SMS to: {}", notification.getRecipient());

            smsSender().sendSms(
                    notification.getRecipient(),
                    notification.getContent()
            );

            markNotificationAsSent(notification);
            log.info("SMS sent successfully to: {}", notification.getRecipient());

        } catch (Exception e) {
            handleNotificationFailure(notification, e);
            throw e;
        }
    }

    // Send push notification
    private void sendPushNotificationInternal(Notification notification) {
        try {
            log.info("Sending push notification to: {}", notification.getRecipient());

            pushNotificationService.sendPushNotification(
                    notification.getRecipient(),
                    notification.getSubject(),
                    notification.getContent()
            );

            markNotificationAsSent(notification);
            log.info("Push notification sent successfully");

        } catch (Exception e) {
            handleNotificationFailure(notification, e);
        }
    }

    // Save in-app notification (doesn't require sending)
    private void saveInAppNotification(Notification notification) {
        notification.setStatus(NotificationStatus.SENT);
        notification.setSentAt(LocalDateTime.now());
        notificationRepository.save(notification);
        log.info("In-app notification saved for user: {}", notification.getUserId());
    }

    // Handle ticket event notifications
    @Transactional
    public void handleTicketEventNotification(NotificationEvent event) {
        log.info("Handling ticket event notification: {}", event.getEventType());

        // Customize notification based on ticket event type
        switch (event.getEventType()) {
            case "TICKET_CREATED" -> sendTicketCreatedNotification(event);
            case "TICKET_ASSIGNED" -> sendTicketAssignedNotification(event);
            case "TICKET_RESOLVED" -> sendTicketResolvedNotification(event);
            case "TICKET_COMMENT_ADDED" -> sendTicketCommentNotification(event);
            default -> processNotificationEvent(event);
        }
    }

    // Handle identity event notifications
    @Transactional
    public void handleIdentityEventNotification(NotificationEvent event) {
        log.info("Handling identity event notification: {}", event.getEventType());

        switch (event.getEventType()) {
            case "ACCOUNT_UNLOCKED" -> sendAccountUnlockedNotification(event);
            case "PASSWORD_RESET" -> sendPasswordResetNotification(event);
            case "MFA_RESET" -> sendMfaResetNotification(event);
            default -> processNotificationEvent(event);
        }
    }

    // Specific notification handlers

    private void sendTicketCreatedNotification(NotificationEvent event) {
        event.setSubject("New Ticket Created: #" + event.getReferenceId());
        processNotificationEvent(event);
    }

    private void sendTicketAssignedNotification(NotificationEvent event) {
        event.setSubject("Ticket Assigned to You: #" + event.getReferenceId());
        processNotificationEvent(event);
    }

    private void sendTicketResolvedNotification(NotificationEvent event) {
        event.setSubject("Ticket Resolved: #" + event.getReferenceId());
        processNotificationEvent(event);
    }

    private void sendTicketCommentNotification(NotificationEvent event) {
        event.setSubject("New Comment on Ticket: #" + event.getReferenceId());
        processNotificationEvent(event);
    }

    private void sendAccountUnlockedNotification(NotificationEvent event) {
        event.setSubject("Your Account Has Been Unlocked");
        processNotificationEvent(event);
    }

    private void sendPasswordResetNotification(NotificationEvent event) {
        event.setSubject("Your Password Has Been Reset");
        processNotificationEvent(event);
    }

    private void sendMfaResetNotification(NotificationEvent event) {
        event.setSubject("Your MFA Has Been Reset");
        processNotificationEvent(event);
    }

    // Mark notification as sent
    private void markNotificationAsSent(Notification notification) {
        notification.setStatus(NotificationStatus.SENT);
        notification.setSentAt(LocalDateTime.now());
        notificationRepository.save(notification);
    }

    // Handle notification failure
    private void handleNotificationFailure(Notification notification, Exception e) {
        log.error("Notification failed: id={}, error={}", notification.getId(), e.getMessage());

        notification.setRetryCount(notification.getRetryCount() + 1);
        notification.setErrorMessage(e.getMessage());

        if (notification.getRetryCount() >= notification.getMaxRetries()) {
            notification.setStatus(NotificationStatus.FAILED);
            log.error("Notification failed permanently after {} retries", notification.getRetryCount());
        } else {
            notification.setStatus(NotificationStatus.RETRYING);
            log.info("Notification will be retried: attempt {}/{}",
                    notification.getRetryCount(), notification.getMaxRetries());
        }

        notificationRepository.save(notification);
    }

    // Create notification entity from event
    private Notification createNotificationFromEvent(NotificationEvent event) throws JsonProcessingException {
        return Notification.builder()
                .type(event.getType())
                .recipient(event.getRecipient())
                .subject(event.getSubject())
                .content(event.getContent())
                .eventType(event.getEventType())
                .eventSource(event.getEventSource())
                .userId(event.getUserId())
                .referenceId(event.getReferenceId())
                .referenceType(event.getReferenceType())
                .templateName(event.getTemplateName())
                .templateData(event.getTemplateData() != null ?
                        objectMapper.writeValueAsString(event.getTemplateData()) : null)
                .scheduledFor(event.getScheduledFor())
                .status(event.getScheduledFor() != null ?
                        NotificationStatus.SCHEDULED : NotificationStatus.PENDING)
                .build();
    }

    // Parse template data from JSON string
    private Object parseTemplateData(String templateDataJson) {
        try {
            return objectMapper.readValue(templateDataJson, Object.class);
        } catch (Exception e) {
            log.error("Error parsing template data: {}", e.getMessage());
            return null;
        }
    }

    // Get notifications for user
    public Page<NotificationResponse> getUserNotifications(String userId, Pageable pageable) {
        return notificationRepository.findByUserId(userId, pageable)
                .map(this::mapToResponse);
    }

    // Retry failed notifications
    @Transactional
    public void retryFailedNotifications() {
        List<Notification> failedNotifications = notificationRepository
                .findByStatusAndRetryCountLessThan(NotificationStatus.RETRYING, 3);

        log.info("Retrying {} failed notifications", failedNotifications.size());

        failedNotifications.forEach(this::sendNotification);
    }

    // Process scheduled notifications
    @Transactional
    public void processScheduledNotifications() {
        List<Notification> scheduledNotifications = notificationRepository
                .findScheduledNotificationsDue(NotificationStatus.SCHEDULED, LocalDateTime.now());

        log.info("Processing {} scheduled notifications", scheduledNotifications.size());

        scheduledNotifications.forEach(notification -> {
            notification.setStatus(NotificationStatus.PENDING);
            sendNotification(notification);
        });
    }

    private NotificationResponse mapToResponse(Notification notification) {
        return NotificationResponse.builder()
                .id(notification.getId())
                .type(notification.getType())
                .recipient(notification.getRecipient())
                .subject(notification.getSubject())
                .status(notification.getStatus())
                .eventType(notification.getEventType())
                .eventSource(notification.getEventSource())
                .retryCount(notification.getRetryCount())
                .errorMessage(notification.getErrorMessage())
                .sentAt(notification.getSentAt())
                .createdAt(notification.getCreatedAt())
                .build();
    }
}
