package com.vegaops.userservice.service;

import com.vegaops.userservice.domain.entity.LoginHistory;
import com.vegaops.userservice.repository.LoginHistoryRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class LoginHistoryService {

    private final LoginHistoryRepository loginHistoryRepository;

    // Record a successful login attempt (async).
    @Transactional
    public void recordSuccessfulLogin(UUID userId, String username, HttpServletRequest request) {
        try {
            LoginHistory loginHistory = buildLoginHistory(userId, username, request, true, null);
            loginHistoryRepository.save(loginHistory);
            log.debug("Recorded successful login for user: {}", username);
        } catch (Exception e) {
            log.error("Failed to record successful login for user: {}", username, e);
        }
    }

    // Record a failed login attempt.
    @Transactional
    public void recordFailedLogin(UUID userId, String username, HttpServletRequest request, String reason) {
        try {
            LoginHistory loginHistory = buildLoginHistory(userId, username, request, false, reason);
            loginHistoryRepository.save(loginHistory);
            log.debug("Recorded failed login for user: {} - Reason: {}", username, reason);
        } catch (Exception e) {
            log.error("Failed to record failed login for user: {}", username, e);
        }
    }

    // Get login history for a user with pagination.
    @Transactional(readOnly = true)
    public Page<LoginHistory> getUserLoginHistory(UUID userId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        return loginHistoryRepository.findByUserIdOrderByLoginTimeDesc(userId, pageable);
    }

    // Get recent failed login attempts for a user within the last N minutes.
    @Transactional(readOnly = true)
    public List<LoginHistory> getRecentFailedAttempts(UUID userId, int minutesAgo) {
        LocalDateTime since = LocalDateTime.now().minusMinutes(minutesAgo);
        return loginHistoryRepository.findRecentFailedAttempts(userId, since);
    }

    // Count failed login attempts for a user within the last N minutes.
    @Transactional(readOnly = true)
    public long countRecentFailedAttempts(UUID userId, int minutesAgo) {
        LocalDateTime since = LocalDateTime.now().minusMinutes(minutesAgo);
        return loginHistoryRepository.countFailedAttemptsSince(userId, since);
    }

    // Get the last successful login for a user.
    @Transactional(readOnly = true)
    public LoginHistory getLastSuccessfulLogin(UUID userId) {
        Pageable pageable = PageRequest.of(0, 1);
        List<LoginHistory> history = loginHistoryRepository.findLastSuccessfulLogin(userId, pageable);
        return history.isEmpty() ? null : history.get(0);
    }

    // Build a LoginHistory object from request data.
    private LoginHistory buildLoginHistory(UUID userId, String username, HttpServletRequest request,
            boolean successful, String failureReason) {
        String ipAddress = null;
        String userAgent = null;

        try {
            if (request != null) {
                ipAddress = extractIpAddress(request);
                userAgent = request.getHeader("User-Agent");
            }
        } catch (Exception e) {
            log.warn("Could not extract request details for login history: {}", e.getMessage());
        }

        return LoginHistory.builder()
                .userId(userId)
                .username(username)
                .ipAddress(ipAddress)
                .userAgent(userAgent)
                .loginSuccessful(successful)
                .failureReason(failureReason)
                .deviceType(extractDeviceType(userAgent))
                .browser(extractBrowser(userAgent))
                .operatingSystem(extractOS(userAgent))
                .build();
    }

    // Extract IP address from request, considering various proxy headers.
    private String extractIpAddress(HttpServletRequest request) {
        if (request == null)
            return null;

        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("X-Real-IP");
        }
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }

        // X-Forwarded-For can contain multiple IPs, take the first one
        if (ip != null && ip.contains(",")) {
            ip = ip.split(",")[0].trim();
        }

        return ip;
    }

    // Extract device type from User-Agent string.
    private String extractDeviceType(String userAgent) {
        if (userAgent == null)
            return "Unknown";

        String ua = userAgent.toLowerCase();
        if (ua.contains("mobile") || ua.contains("android") || ua.contains("iphone")) {
            return "Mobile";
        } else if (ua.contains("tablet") || ua.contains("ipad")) {
            return "Tablet";
        } else {
            return "Desktop";
        }
    }

    // Extract browser from User-Agent string.
    private String extractBrowser(String userAgent) {
        if (userAgent == null)
            return "Unknown";

        String ua = userAgent.toLowerCase();
        if (ua.contains("edg"))
            return "Edge";
        if (ua.contains("chrome"))
            return "Chrome";
        if (ua.contains("safari") && !ua.contains("chrome"))
            return "Safari";
        if (ua.contains("firefox"))
            return "Firefox";
        if (ua.contains("opera") || ua.contains("opr"))
            return "Opera";

        return "Other";
    }

    // Extract operating system from User-Agent string.
    private String extractOS(String userAgent) {
        if (userAgent == null)
            return "Unknown";

        String ua = userAgent.toLowerCase();
        if (ua.contains("windows"))
            return "Windows";
        if (ua.contains("mac"))
            return "MacOS";
        if (ua.contains("linux"))
            return "Linux";
        if (ua.contains("android"))
            return "Android";
        if (ua.contains("iphone") || ua.contains("ipad"))
            return "iOS";

        return "Other";
    }

    // Clean old login history records (for scheduled cleanup tasks).
    @Transactional
    public void deleteOldRecords(int daysToKeep) {
        LocalDateTime cutoffDate = LocalDateTime.now().minusDays(daysToKeep);
        loginHistoryRepository.deleteByLoginTimeBefore(cutoffDate);
        log.info("Deleted login history records older than {} days", daysToKeep);
    }
}
