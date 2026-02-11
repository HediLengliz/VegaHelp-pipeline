package com.vegaops.notification.repository;

import com.vegaops.notification.entity.Notification;
import com.vegaops.notification.entity.enums.NotificationStatus;
import com.vegaops.notification.entity.enums.NotificationType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByStatus(NotificationStatus status);

    List<Notification> findByStatusAndRetryCountLessThan(NotificationStatus status, Integer maxRetries);

    Page<Notification> findByUserId(String userId, Pageable pageable);

    Page<Notification> findByRecipient(String recipient, Pageable pageable);

    Page<Notification> findByType(NotificationType type, Pageable pageable);

    @Query("SELECT n FROM Notification n WHERE n.status = :status AND n.scheduledFor <= :now")
    List<Notification> findScheduledNotificationsDue(
            @Param("status") NotificationStatus status,
            @Param("now") LocalDateTime now
    );

    @Query("SELECT n FROM Notification n WHERE n.eventType = :eventType AND n.userId = :userId ORDER BY n.createdAt DESC")
    Page<Notification> findByEventTypeAndUserId(
            @Param("eventType") String eventType,
            @Param("userId") String userId,
            Pageable pageable
    );

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.status = :status")
    Long countByStatus(@Param("status") NotificationStatus status);

    @Query("SELECT n.type, COUNT(n) FROM Notification n GROUP BY n.type")
    List<Object[]> countByType();

    @Query("SELECT n.status, COUNT(n) FROM Notification n GROUP BY n.status")
    List<Object[]> countByStatus();
}
