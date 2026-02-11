package com.vegaops.userservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardStatsResponse {

    // Ticket Statistics
    private TicketStats ticketStats;

    // User Statistics
    private UserStats userStats;

    // Asset Statistics
    private AssetStats assetStats;

    // BitLocker Statistics
    private BitLockerStats bitLockerStats;

    // Audit Statistics
    private AuditStats auditStats;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TicketStats {
        private Long totalTickets;
        private Long openTickets;
        private Long inProgressTickets;
        private Long resolvedTickets;
        private Long closedTickets;
        private Long ticketsCreatedToday;
        private Long ticketsResolvedThisWeek;
        private Long criticalTickets;
        private Long highPriorityTickets;
        private Map<String, Long> ticketsByStatus;
        private Map<String, Long> ticketsByPriority;
        private Map<String, Long> ticketsByCategory;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserStats {
        private Long totalUsers;
        private Long activeUsers; // Logged in last 30 days
        private Long inactiveUsers;
        private Long newUsersThisMonth;
        private Map<String, Long> usersByRole;
        private Map<String, Long> usersByStatus;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AssetStats {
        private Long totalAssets;
        private Long onlineAssets;
        private Long offlineAssets;
        private Long assetsAddedThisMonth;
        private Map<String, Long> assetsByPlatform;
        private Map<String, Long> assetsByStatus;
        private Map<String, Long> assetsByClient;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BitLockerStats {
        private Long totalMachinesWithBitLocker;
        private Long bitLockerEnabled;
        private Long bitLockerDisabled;
        private Long bitLockerKeysRetrievedToday;
        private Long bitLockerKeysRetrievedThisWeek;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AuditStats {
        private Long totalAuditLogs;
        private Long auditLogsToday;
        private Long auditLogsThisWeek;
        private Long highRiskActionsThisMonth;
        private Map<String, Long> auditLogsByAction;
        private Map<String, Long> auditLogsByUser;
    }
}
