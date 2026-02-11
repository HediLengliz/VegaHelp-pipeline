package com.vegaops.userservice.repository;

import com.vegaops.userservice.domain.entity.LoginHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

// Repository for managing LoginHistory entities. Provides queries for login history tracking and security monitoring.
@Repository
public interface LoginHistoryRepository extends JpaRepository<LoginHistory, UUID> {

    // Find all login history for a specific user, ordered by login time descending.
    Page<LoginHistory> findByUserIdOrderByLoginTimeDesc(UUID userId, Pageable pageable);

    // Find recent failed login attempts for a user within a time window.
    @Query("SELECT lh FROM LoginHistory lh WHERE lh.userId = :userId " +
            "AND lh.loginSuccessful = false " +
            "AND lh.loginTime >= :since " +
            "ORDER BY lh.loginTime DESC")
    List<LoginHistory> findRecentFailedAttempts(
            @Param("userId") UUID userId,
            @Param("since") LocalDateTime since);

    // Count failed login attempts for a user within a time window.
    @Query("SELECT COUNT(lh) FROM LoginHistory lh WHERE lh.userId = :userId " +
            "AND lh.loginSuccessful = false " +
            "AND lh.loginTime >= :since")
    long countFailedAttemptsSince(
            @Param("userId") UUID userId,
            @Param("since") LocalDateTime since);

    // Find all login attempts from a specific IP address.
    Page<LoginHistory> findByIpAddressOrderByLoginTimeDesc(String ipAddress, Pageable pageable);

    // Find successful logins for a user within a date range.
    @Query("SELECT lh FROM LoginHistory lh WHERE lh.userId = :userId " +
            "AND lh.loginSuccessful = true " +
            "AND lh.loginTime BETWEEN :startDate AND :endDate " +
            "ORDER BY lh.loginTime DESC")
    List<LoginHistory> findSuccessfulLoginsBetween(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    // Find the last successful login for a user.
    @Query("SELECT lh FROM LoginHistory lh WHERE lh.userId = :userId " +
            "AND lh.loginSuccessful = true " +
            "ORDER BY lh.loginTime DESC")
    List<LoginHistory> findLastSuccessfulLogin(@Param("userId") UUID userId, Pageable pageable);

    // Delete old login history records (for cleanup/archival).
    void deleteByLoginTimeBefore(LocalDateTime before);

    // Find login history within a date range.
    @Query("SELECT lh FROM LoginHistory lh WHERE lh.loginTime >= :startDate ORDER BY lh.loginTime DESC")
    List<LoginHistory> findRecentLogins(@Param("startDate") LocalDateTime startDate);

    // Find login history within a date range with limit.
    @Query("SELECT lh FROM LoginHistory lh WHERE lh.loginTime >= :startDate ORDER BY lh.loginTime DESC")
    List<LoginHistory> findRecentLoginsWithLimit(@Param("startDate") LocalDateTime startDate, Pageable pageable);

    // Count logins by date (for activity charts).
    @Query("SELECT DATE(lh.loginTime) as date, COUNT(lh) as count, SUM(CASE WHEN lh.loginSuccessful = true THEN 1 ELSE 0 END) as successful " +
           "FROM LoginHistory lh WHERE lh.loginTime >= :startDate GROUP BY DATE(lh.loginTime)")
    List<LoginCountProjection> countLoginsByDate(@Param("startDate") LocalDateTime startDate);

    // Projection for login counts
    interface LoginCountProjection {
        java.sql.Date getDate();
        Long getCount();
        Long getSuccessful();
    }
}
