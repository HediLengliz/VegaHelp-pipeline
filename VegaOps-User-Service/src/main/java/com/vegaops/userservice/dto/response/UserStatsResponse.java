package com.vegaops.userservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

// Response DTO for user statistics.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserStatsResponse {

    private long totalUsers;
    private long activeUsers;
    private long inactiveUsers;
    private long newUsersThisMonth;
    private long adminUsers;
    private long managerUsers;
    private long regularUsers;
    private long guestUsers;
    private long enabledUsers;
    private long disabledUsers;
    private double activeUsersPercentage;
    private double newUsersGrowthRate;
    private Map<String, Long> usersByRole;
    private Map<String, Long> usersByStatus;
    private List<TimeSeriesData> userGrowthTimeline;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TimeSeriesData {
        private String date;
        private long count;
        private long newUsers;
        private long activeUsers;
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
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActivityEvent {
        private String type; // LOGIN, REGISTRATION, FAILED_LOGIN, etc.
        private String userId;
        private String username;
        private String fullName;
        private LocalDateTime timestamp;
        private String description;
        private String ipAddress;
    }
}
