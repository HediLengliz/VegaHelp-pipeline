package com.vegaops.userservice.service;

import com.vegaops.userservice.client.AssetServiceClient;
import com.vegaops.userservice.client.AuditServiceClient;
import com.vegaops.userservice.client.BitLockerServiceClient;
import com.vegaops.userservice.client.TicketServiceClient;
import com.vegaops.userservice.dto.response.ChartDataResponse;
import com.vegaops.userservice.dto.response.DashboardStatsResponse;
import com.vegaops.userservice.dto.response.TimelineDataResponse;
import com.vegaops.userservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DashboardStatsService {

    private final UserRepository userRepository;
    private final TicketServiceClient ticketServiceClient;
    private final AssetServiceClient assetServiceClient;
    private final AuditServiceClient auditServiceClient;
    private final BitLockerServiceClient bitLockerServiceClient;

    public DashboardStatsResponse getDashboardStats() {
        log.info("Fetching comprehensive dashboard statistics");

        return DashboardStatsResponse.builder()
                .ticketStats(getTicketStats())
                .userStats(getUserStats())
                .assetStats(getAssetStats())
                .bitLockerStats(getBitLockerStats())
                .auditStats(getAuditStats())
                .build();
    }

    public DashboardStatsResponse.TicketStats getTicketStats() {
        try {
            Map<String, Long> byStatus = ticketServiceClient.getTicketsByStatus();
            Map<String, Long> byPriority = ticketServiceClient.getTicketsByPriority();
            Map<String, Long> byCategory = ticketServiceClient.getTicketsByCategory();

            return DashboardStatsResponse.TicketStats.builder()
                    .totalTickets(ticketServiceClient.getTotalTicketsCount())
                    .openTickets(byStatus.getOrDefault("OPEN", 0L))
                    .inProgressTickets(byStatus.getOrDefault("IN_PROGRESS", 0L))
                    .resolvedTickets(byStatus.getOrDefault("RESOLVED", 0L))
                    .closedTickets(byStatus.getOrDefault("CLOSED", 0L))
                    .ticketsCreatedToday(ticketServiceClient.getTicketsCreatedToday())
                    .ticketsResolvedThisWeek(ticketServiceClient.getTicketsResolvedThisWeek())
                    .criticalTickets(byPriority.getOrDefault("CRITICAL", 0L))
                    .highPriorityTickets(byPriority.getOrDefault("HIGH", 0L))
                    .ticketsByStatus(byStatus)
                    .ticketsByPriority(byPriority)
                    .ticketsByCategory(byCategory)
                    .build();
        } catch (Exception e) {
            log.error("Error fetching ticket stats", e);
            return DashboardStatsResponse.TicketStats.builder()
                    .totalTickets(0L)
                    .ticketsByStatus(new HashMap<>())
                    .ticketsByPriority(new HashMap<>())
                    .ticketsByCategory(new HashMap<>())
                    .build();
        }
    }

    public DashboardStatsResponse.UserStats getUserStats() {
        try {
            long totalUsers = userRepository.count();
            LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);
            long activeUsers = userRepository.countByLastLoginAfter(thirtyDaysAgo);
            long inactiveUsers = totalUsers - activeUsers;

            LocalDateTime startOfMonth = LocalDateTime.now().withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0);
            long newUsersThisMonth = userRepository.countByCreatedAtAfter(startOfMonth);

            // Group users by role
            Map<String, Long> usersByRole = userRepository.findAll()
                    .stream()
                    .collect(Collectors.groupingBy(
                            user -> user.getRole().name(),
                            Collectors.counting()));

            // Group users by enabled status
            Map<String, Long> usersByStatus = userRepository.findAll()
                    .stream()
                    .collect(Collectors.groupingBy(
                            user -> user.getEnabled() ? "ENABLED" : "DISABLED",
                            Collectors.counting()));

            return DashboardStatsResponse.UserStats.builder()
                    .totalUsers(totalUsers)
                    .activeUsers(activeUsers)
                    .inactiveUsers(inactiveUsers)
                    .newUsersThisMonth(newUsersThisMonth)
                    .usersByRole(usersByRole)
                    .usersByStatus(usersByStatus)
                    .build();
        } catch (Exception e) {
            log.error("Error fetching user stats", e);
            return DashboardStatsResponse.UserStats.builder()
                    .totalUsers(0L)
                    .usersByRole(new HashMap<>())
                    .usersByStatus(new HashMap<>())
                    .build();
        }
    }

    public DashboardStatsResponse.AssetStats getAssetStats() {
        try {
            Map<String, Long> byPlatform = assetServiceClient.getAssetsByPlatform();
            Map<String, Long> byStatus = assetServiceClient.getAssetsByStatus();
            Map<String, Long> byClient = assetServiceClient.getAssetsByClient();

            return DashboardStatsResponse.AssetStats.builder()
                    .totalAssets(assetServiceClient.getTotalAssetsCount())
                    .onlineAssets(byStatus.getOrDefault("ONLINE", 0L))
                    .offlineAssets(byStatus.getOrDefault("OFFLINE", 0L))
                    .assetsAddedThisMonth(assetServiceClient.getAssetsAddedThisMonth())
                    .assetsByPlatform(byPlatform)
                    .assetsByStatus(byStatus)
                    .assetsByClient(byClient)
                    .build();
        } catch (Exception e) {
            log.error("Error fetching asset stats", e);
            return DashboardStatsResponse.AssetStats.builder()
                    .totalAssets(0L)
                    .assetsByPlatform(new HashMap<>())
                    .assetsByStatus(new HashMap<>())
                    .assetsByClient(new HashMap<>())
                    .build();
        }
    }

    public DashboardStatsResponse.BitLockerStats getBitLockerStats() {
        try {
            return DashboardStatsResponse.BitLockerStats.builder()
                    .totalMachinesWithBitLocker(bitLockerServiceClient.getTotalMachinesWithBitLocker())
                    .bitLockerEnabled(bitLockerServiceClient.getBitLockerEnabled())
                    .bitLockerDisabled(bitLockerServiceClient.getBitLockerDisabled())
                    .bitLockerKeysRetrievedToday(bitLockerServiceClient.getKeysRetrievedToday())
                    .bitLockerKeysRetrievedThisWeek(bitLockerServiceClient.getKeysRetrievedThisWeek())
                    .build();
        } catch (Exception e) {
            log.error("Error fetching BitLocker stats", e);
            return DashboardStatsResponse.BitLockerStats.builder()
                    .totalMachinesWithBitLocker(0L)
                    .bitLockerEnabled(0L)
                    .bitLockerDisabled(0L)
                    .build();
        }
    }

    public DashboardStatsResponse.AuditStats getAuditStats() {
        try {
            Map<String, Long> byAction = auditServiceClient.getAuditLogsByAction(30);
            Map<String, Long> byUser = auditServiceClient.getAuditLogsByUser(30);

            return DashboardStatsResponse.AuditStats.builder()
                    .totalAuditLogs(auditServiceClient.getTotalAuditLogsCount())
                    .auditLogsToday(auditServiceClient.getAuditLogsToday())
                    .auditLogsThisWeek(auditServiceClient.getAuditLogsThisWeek())
                    .highRiskActionsThisMonth(auditServiceClient.getHighRiskActionsThisMonth())
                    .auditLogsByAction(byAction)
                    .auditLogsByUser(byUser)
                    .build();
        } catch (Exception e) {
            log.error("Error fetching audit stats", e);
            return DashboardStatsResponse.AuditStats.builder()
                    .totalAuditLogs(0L)
                    .auditLogsByAction(new HashMap<>())
                    .auditLogsByUser(new HashMap<>())
                    .build();
        }
    }

    public TimelineDataResponse getTicketsTimeline(int days) {
        try {
            // TODO: Parse the timeline data from Ticket Service
            // For now, return empty timeline
            return TimelineDataResponse.builder()
                    .label("Tickets Created")
                    .period("daily")
                    .data(new ArrayList<>())
                    .build();
        } catch (Exception e) {
            log.error("Error fetching tickets timeline", e);
            return TimelineDataResponse.builder()
                    .label("Tickets Created")
                    .period("daily")
                    .data(new ArrayList<>())
                    .build();
        }
    }

    public ChartDataResponse getTicketsByStatus() {
        try {
            Map<String, Long> byStatus = ticketServiceClient.getTicketsByStatus();
            long total = byStatus.values().stream().mapToLong(Long::longValue).sum();

            List<ChartDataResponse.ChartDataPoint> dataPoints = byStatus.entrySet().stream()
                    .map(entry -> ChartDataResponse.ChartDataPoint.builder()
                            .label(entry.getKey())
                            .value(entry.getValue())
                            .percentage(total > 0 ? (entry.getValue() * 100.0 / total) : 0.0)
                            .color(getStatusColor(entry.getKey()))
                            .build())
                    .collect(Collectors.toList());

            return ChartDataResponse.builder()
                    .chartType("pie")
                    .title("Tickets by Status")
                    .total(total)
                    .data(dataPoints)
                    .build();
        } catch (Exception e) {
            log.error("Error fetching tickets by status", e);
            return ChartDataResponse.builder()
                    .chartType("pie")
                    .title("Tickets by Status")
                    .total(0L)
                    .data(new ArrayList<>())
                    .build();
        }
    }

    public ChartDataResponse getTicketsByPriority() {
        try {
            Map<String, Long> byPriority = ticketServiceClient.getTicketsByPriority();
            long total = byPriority.values().stream().mapToLong(Long::longValue).sum();

            List<ChartDataResponse.ChartDataPoint> dataPoints = byPriority.entrySet().stream()
                    .map(entry -> ChartDataResponse.ChartDataPoint.builder()
                            .label(entry.getKey())
                            .value(entry.getValue())
                            .percentage(total > 0 ? (entry.getValue() * 100.0 / total) : 0.0)
                            .color(getPriorityColor(entry.getKey()))
                            .build())
                    .collect(Collectors.toList());

            return ChartDataResponse.builder()
                    .chartType("bar")
                    .title("Tickets by Priority")
                    .total(total)
                    .data(dataPoints)
                    .build();
        } catch (Exception e) {
            log.error("Error fetching tickets by priority", e);
            return ChartDataResponse.builder()
                    .chartType("bar")
                    .title("Tickets by Priority")
                    .total(0L)
                    .data(new ArrayList<>())
                    .build();
        }
    }

    public ChartDataResponse getUserActivity(int days) {
        // Implementation for user activity chart
        return ChartDataResponse.builder()
                .chartType("area")
                .title("User Activity")
                .total(0L)
                .data(new ArrayList<>())
                .build();
    }

    public ChartDataResponse getAssetsByPlatform() {
        try {
            Map<String, Long> byPlatform = assetServiceClient.getAssetsByPlatform();
            long total = byPlatform.values().stream().mapToLong(Long::longValue).sum();

            List<ChartDataResponse.ChartDataPoint> dataPoints = byPlatform.entrySet().stream()
                    .map(entry -> ChartDataResponse.ChartDataPoint.builder()
                            .label(entry.getKey())
                            .value(entry.getValue())
                            .percentage(total > 0 ? (entry.getValue() * 100.0 / total) : 0.0)
                            .build())
                    .collect(Collectors.toList());

            return ChartDataResponse.builder()
                    .chartType("donut")
                    .title("Assets by Platform")
                    .total(total)
                    .data(dataPoints)
                    .build();
        } catch (Exception e) {
            log.error("Error fetching assets by platform", e);
            return ChartDataResponse.builder()
                    .chartType("donut")
                    .title("Assets by Platform")
                    .total(0L)
                    .data(new ArrayList<>())
                    .build();
        }
    }

    public ChartDataResponse getAuditByAction(int days) {
        try {
            Map<String, Long> byAction = auditServiceClient.getAuditLogsByAction(days);
            long total = byAction.values().stream().mapToLong(Long::longValue).sum();

            List<ChartDataResponse.ChartDataPoint> dataPoints = byAction.entrySet().stream()
                    .map(entry -> ChartDataResponse.ChartDataPoint.builder()
                            .label(entry.getKey())
                            .value(entry.getValue())
                            .percentage(total > 0 ? (entry.getValue() * 100.0 / total) : 0.0)
                            .build())
                    .collect(Collectors.toList());

            return ChartDataResponse.builder()
                    .chartType("bar")
                    .title("Audit Logs by Action")
                    .total(total)
                    .data(dataPoints)
                    .build();
        } catch (Exception e) {
            log.error("Error fetching audit by action", e);
            return ChartDataResponse.builder()
                    .chartType("bar")
                    .title("Audit Logs by Action")
                    .total(0L)
                    .data(new ArrayList<>())
                    .build();
        }
    }

    // Helper methods for colors
    private String getStatusColor(String status) {
        return switch (status.toUpperCase()) {
            case "OPEN" -> "#3B82F6"; // Blue
            case "IN_PROGRESS" -> "#F59E0B"; // Amber
            case "RESOLVED" -> "#10B981"; // Green
            case "CLOSED" -> "#6B7280"; // Gray
            default -> "#8B5CF6"; // Purple
        };
    }

    private String getPriorityColor(String priority) {
        return switch (priority.toUpperCase()) {
            case "CRITICAL" -> "#EF4444"; // Red
            case "HIGH" -> "#F59E0B"; // Orange
            case "MEDIUM" -> "#F59E0B"; // Yellow
            case "LOW" -> "#10B981"; // Green
            default -> "#6B7280"; // Gray
        };
    }
}
