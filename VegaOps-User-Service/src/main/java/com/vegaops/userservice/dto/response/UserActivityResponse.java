package com.vegaops.userservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

// Response DTO for user activity and login statistics.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserActivityResponse {

    private int periodDays;
    private long totalLogins;
    private long successfulLogins;
    private long failedLogins;
    private List<DailyActivity> dailyActivity;
    private List<RecentLoginInfo> recentLogins;
    private List<ActivityEvent> recentActivity;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DailyActivity {
        private LocalDate date;
        private String dateLabel;
        private long totalLogins;
        private long successfulLogins;
        private long failedLogins;
        private long uniqueUsers;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecentLoginInfo {
        private String userId;
        private String username;
        private String fullName;
        private String email;
        private String profilePictureUrl;
        private LocalDateTime loginTime;
        private boolean loginSuccessful;
        private String ipAddress;
        private String failureReason;
        private String role;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActivityEvent {
        private String type;
        private String userId;
        private String username;
        private String fullName;
        private String email;
        private LocalDateTime timestamp;
        private String description;
        private String ipAddress;
        private boolean success;
    }
}
