package com.vegaops.userservice.service;

import com.vegaops.userservice.domain.entity.LoginHistory;
import com.vegaops.userservice.domain.entity.User;
import com.vegaops.userservice.domain.enums.Role;
import com.vegaops.userservice.dto.response.RoleStatsResponse;
import com.vegaops.userservice.dto.response.UserActivityResponse;
import com.vegaops.userservice.dto.response.UserStatsResponse;
import com.vegaops.userservice.repository.LoginHistoryRepository;
import com.vegaops.userservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

// Service for calculating and retrieving user statistics.
@Service
@RequiredArgsConstructor
@Slf4j
public class UserStatsService {

    private final UserRepository userRepository;
    private final LoginHistoryRepository loginHistoryRepository;

    private static final String[] CHART_COLORS = {
        "#207ba7", // Primary - Admin
        "#22c55e", // Success - Manager  
        "#f59e0b", // Warning - User
        "#8b5cf6", // Purple - Guest
        "#ef4444", // Danger
        "#3b82f6", // Info
    };

    // Get comprehensive user statistics.
    public UserStatsResponse getUserStats() {
        log.info("Fetching comprehensive user statistics");

        try {
            long totalUsers = userRepository.count();
            
            // Active users (logged in within last 30 days)
            LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);
            long activeUsers = userRepository.countByLastLoginAfter(thirtyDaysAgo);
            long inactiveUsers = totalUsers - activeUsers;

            // New users this month
            LocalDateTime startOfMonth = LocalDateTime.now()
                    .withDayOfMonth(1)
                    .withHour(0)
                    .withMinute(0)
                    .withSecond(0);
            long newUsersThisMonth = userRepository.countByCreatedAtAfter(startOfMonth);

            // Users by role
            List<User> allUsers = userRepository.findAll();
            Map<String, Long> usersByRole = allUsers.stream()
                    .collect(Collectors.groupingBy(
                            user -> user.getRole() != null ? user.getRole().name() : "UNKNOWN",
                            Collectors.counting()));

            // Users by status
            Map<String, Long> usersByStatus = allUsers.stream()
                    .collect(Collectors.groupingBy(
                            user -> Boolean.TRUE.equals(user.getEnabled()) ? "ACTIVE" : "INACTIVE",
                            Collectors.counting()));

            // Count by specific roles
            long adminUsers = usersByRole.getOrDefault("ADMIN", 0L) + usersByRole.getOrDefault("SUPER_ADMIN", 0L);
            long managerUsers = usersByRole.getOrDefault("MANAGER", 0L);
            long regularUsers = usersByRole.getOrDefault("USER", 0L);
            long guestUsers = usersByRole.getOrDefault("GUEST", 0L);

            // Enabled/Disabled counts
            long enabledUsers = usersByStatus.getOrDefault("ACTIVE", 0L);
            long disabledUsers = usersByStatus.getOrDefault("INACTIVE", 0L);

            // Calculate percentages
            double activeUsersPercentage = totalUsers > 0 ? (activeUsers * 100.0 / totalUsers) : 0;
            
            // Calculate growth rate (compare with last month)
            LocalDateTime startOfLastMonth = startOfMonth.minusMonths(1);
            LocalDateTime endOfLastMonth = startOfMonth.minusSeconds(1);
            long newUsersLastMonth = allUsers.stream()
                    .filter(u -> u.getCreatedAt() != null && 
                            u.getCreatedAt().isAfter(startOfLastMonth) && 
                            u.getCreatedAt().isBefore(endOfLastMonth))
                    .count();
            
            double newUsersGrowthRate = newUsersLastMonth > 0 
                    ? ((newUsersThisMonth - newUsersLastMonth) * 100.0 / newUsersLastMonth)
                    : (newUsersThisMonth > 0 ? 100.0 : 0);

            // Generate user growth timeline (last 30 days)
            List<UserStatsResponse.TimeSeriesData> userGrowthTimeline = generateUserGrowthTimeline(30);

            return UserStatsResponse.builder()
                    .totalUsers(totalUsers)
                    .activeUsers(activeUsers)
                    .inactiveUsers(inactiveUsers)
                    .newUsersThisMonth(newUsersThisMonth)
                    .adminUsers(adminUsers)
                    .managerUsers(managerUsers)
                    .regularUsers(regularUsers)
                    .guestUsers(guestUsers)
                    .enabledUsers(enabledUsers)
                    .disabledUsers(disabledUsers)
                    .activeUsersPercentage(Math.round(activeUsersPercentage * 10.0) / 10.0)
                    .newUsersGrowthRate(Math.round(newUsersGrowthRate * 10.0) / 10.0)
                    .usersByRole(usersByRole)
                    .usersByStatus(usersByStatus)
                    .userGrowthTimeline(userGrowthTimeline)
                    .build();

        } catch (Exception e) {
            log.error("Error fetching user stats", e);
            return UserStatsResponse.builder()
                    .totalUsers(0)
                    .activeUsers(0)
                    .inactiveUsers(0)
                    .newUsersThisMonth(0)
                    .usersByRole(new HashMap<>())
                    .usersByStatus(new HashMap<>())
                    .userGrowthTimeline(new ArrayList<>())
                    .build();
        }
    }

    // Get user statistics grouped by role.
    public RoleStatsResponse getUsersByRoleStats() {
        log.info("Fetching user role statistics");

        try {
            List<User> allUsers = userRepository.findAll();
            long totalUsers = allUsers.size();

            // Group by role with counts
            Map<Role, List<User>> usersByRoleMap = allUsers.stream()
                    .filter(u -> u.getRole() != null)
                    .collect(Collectors.groupingBy(User::getRole));

            LocalDateTime startOfMonth = LocalDateTime.now()
                    .withDayOfMonth(1)
                    .withHour(0)
                    .withMinute(0)
                    .withSecond(0);

            List<RoleStatsResponse.RoleCount> roleDistribution = new ArrayList<>();
            List<RoleStatsResponse.RoleDetail> roleDetails = new ArrayList<>();
            Map<String, Long> usersByRole = new HashMap<>();

            int colorIndex = 0;
            for (Role role : Role.values()) {
                List<User> roleUsers = usersByRoleMap.getOrDefault(role, new ArrayList<>());
                long count = roleUsers.size();
                long activeCount = roleUsers.stream()
                        .filter(u -> Boolean.TRUE.equals(u.getEnabled()))
                        .count();
                long newThisMonth = roleUsers.stream()
                        .filter(u -> u.getCreatedAt() != null && u.getCreatedAt().isAfter(startOfMonth))
                        .count();
                double percentage = totalUsers > 0 ? (count * 100.0 / totalUsers) : 0;

                roleDistribution.add(RoleStatsResponse.RoleCount.builder()
                        .role(role.name())
                        .count(count)
                        .percentage(Math.round(percentage * 10.0) / 10.0)
                        .color(CHART_COLORS[colorIndex % CHART_COLORS.length])
                        .build());

                roleDetails.add(RoleStatsResponse.RoleDetail.builder()
                        .role(role.name())
                        .totalCount(count)
                        .activeCount(activeCount)
                        .inactiveCount(count - activeCount)
                        .newThisMonth(newThisMonth)
                        .percentageOfTotal(Math.round(percentage * 10.0) / 10.0)
                        .build());

                usersByRole.put(role.name(), count);
                colorIndex++;
            }

            return RoleStatsResponse.builder()
                    .totalUsers(totalUsers)
                    .roleDistribution(roleDistribution)
                    .usersByRole(usersByRole)
                    .roleDetails(roleDetails)
                    .build();

        } catch (Exception e) {
            log.error("Error fetching role stats", e);
            return RoleStatsResponse.builder()
                    .totalUsers(0)
                    .roleDistribution(new ArrayList<>())
                    .usersByRole(new HashMap<>())
                    .roleDetails(new ArrayList<>())
                    .build();
        }
    }

    // Get user activity timeline.
    public UserActivityResponse getUserActivityTimeline(int days) {
        log.info("Fetching user activity timeline for {} days", days);

        try {
            LocalDateTime startDate = LocalDateTime.now().minusDays(days);
            
            // Get all login history in the date range
            // Note: For large datasets, this should be optimized with a custom query
            List<LoginHistory> allHistory = loginHistoryRepository.findAll();
            List<LoginHistory> filteredHistory = allHistory.stream()
                    .filter(h -> h.getLoginTime() != null && h.getLoginTime().isAfter(startDate))
                    .collect(Collectors.toList());

            // Group by date
            Map<LocalDate, List<LoginHistory>> historyByDate = filteredHistory.stream()
                    .collect(Collectors.groupingBy(h -> h.getLoginTime().toLocalDate()));

            // Build daily activity
            List<UserActivityResponse.DailyActivity> dailyActivity = new ArrayList<>();
            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM dd");
            DateTimeFormatter dayFormatter = DateTimeFormatter.ofPattern("EEE");

            for (int i = days - 1; i >= 0; i--) {
                LocalDate date = LocalDate.now().minusDays(i);
                List<LoginHistory> dayHistory = historyByDate.getOrDefault(date, new ArrayList<>());
                
                long totalLogins = dayHistory.size();
                long successfulLogins = dayHistory.stream()
                        .filter(LoginHistory::getLoginSuccessful)
                        .count();
                long failedLogins = totalLogins - successfulLogins;
                long uniqueUsers = dayHistory.stream()
                        .map(LoginHistory::getUserId)
                        .distinct()
                        .count();

                dailyActivity.add(UserActivityResponse.DailyActivity.builder()
                        .date(date)
                        .dateLabel(date.format(i < 7 ? dayFormatter : formatter))
                        .totalLogins(totalLogins)
                        .successfulLogins(successfulLogins)
                        .failedLogins(failedLogins)
                        .uniqueUsers(uniqueUsers)
                        .build());
            }

            long totalLogins = filteredHistory.size();
            long successfulLogins = filteredHistory.stream()
                    .filter(LoginHistory::getLoginSuccessful)
                    .count();
            long failedLogins = totalLogins - successfulLogins;

            return UserActivityResponse.builder()
                    .periodDays(days)
                    .totalLogins(totalLogins)
                    .successfulLogins(successfulLogins)
                    .failedLogins(failedLogins)
                    .dailyActivity(dailyActivity)
                    .recentLogins(new ArrayList<>())
                    .recentActivity(new ArrayList<>())
                    .build();

        } catch (Exception e) {
            log.error("Error fetching user activity timeline", e);
            return UserActivityResponse.builder()
                    .periodDays(days)
                    .totalLogins(0)
                    .successfulLogins(0)
                    .failedLogins(0)
                    .dailyActivity(new ArrayList<>())
                    .recentLogins(new ArrayList<>())
                    .recentActivity(new ArrayList<>())
                    .build();
        }
    }

    // Get recent login history.
    public UserActivityResponse getRecentLogins(int limit) {
        log.info("Fetching {} recent logins", limit);

        try {
            // Get all login history and sort by time
            List<LoginHistory> allHistory = loginHistoryRepository.findAll();
            List<LoginHistory> recentHistory = allHistory.stream()
                    .sorted(Comparator.comparing(LoginHistory::getLoginTime).reversed())
                    .limit(limit)
                    .collect(Collectors.toList());

            // Get user details for each login
            List<UserActivityResponse.RecentLoginInfo> recentLogins = new ArrayList<>();
            List<UserActivityResponse.ActivityEvent> recentActivity = new ArrayList<>();

            for (LoginHistory history : recentHistory) {
                Optional<User> userOpt = userRepository.findById(history.getUserId());
                User user = userOpt.orElse(null);

                String fullName = user != null 
                        ? (user.getFirstName() != null && user.getLastName() != null 
                            ? user.getFirstName() + " " + user.getLastName()
                            : history.getUsername())
                        : history.getUsername();

                // Add to recent logins
                recentLogins.add(UserActivityResponse.RecentLoginInfo.builder()
                        .userId(history.getUserId() != null ? history.getUserId().toString() : null)
                        .username(history.getUsername())
                        .fullName(fullName)
                        .email(user != null ? user.getEmail() : null)
                        .profilePictureUrl(user != null ? user.getProfilePictureUrl() : null)
                        .loginTime(history.getLoginTime())
                        .loginSuccessful(history.getLoginSuccessful())
                        .ipAddress(history.getIpAddress())
                        .failureReason(history.getFailureReason())
                        .role(user != null && user.getRole() != null ? user.getRole().name() : "UNKNOWN")
                        .build());

                // Add to activity feed
                String activityType = history.getLoginSuccessful() ? "LOGIN" : "FAILED_LOGIN";
                String description = history.getLoginSuccessful() 
                        ? "User logged in successfully" 
                        : "Failed login attempt: " + (history.getFailureReason() != null ? history.getFailureReason() : "Unknown reason");

                recentActivity.add(UserActivityResponse.ActivityEvent.builder()
                        .type(activityType)
                        .userId(history.getUserId() != null ? history.getUserId().toString() : null)
                        .username(history.getUsername())
                        .fullName(fullName)
                        .email(user != null ? user.getEmail() : null)
                        .timestamp(history.getLoginTime())
                        .description(description)
                        .ipAddress(history.getIpAddress())
                        .success(history.getLoginSuccessful())
                        .build());
            }

            // Add recent user registrations to activity
            LocalDateTime recentCutoff = LocalDateTime.now().minusDays(7);
            List<User> recentUsers = userRepository.findAll().stream()
                    .filter(u -> u.getCreatedAt() != null && u.getCreatedAt().isAfter(recentCutoff))
                    .sorted(Comparator.comparing(User::getCreatedAt).reversed())
                    .limit(limit / 2)
                    .collect(Collectors.toList());

            for (User user : recentUsers) {
                String fullName = user.getFirstName() != null && user.getLastName() != null
                        ? user.getFirstName() + " " + user.getLastName()
                        : user.getUsername();

                recentActivity.add(UserActivityResponse.ActivityEvent.builder()
                        .type("REGISTRATION")
                        .userId(user.getId() != null ? user.getId().toString() : null)
                        .username(user.getUsername())
                        .fullName(fullName)
                        .email(user.getEmail())
                        .timestamp(user.getCreatedAt())
                        .description("New user registered")
                        .ipAddress(null)
                        .success(true)
                        .build());
            }

            // Sort activity by timestamp
            recentActivity.sort(Comparator.comparing(UserActivityResponse.ActivityEvent::getTimestamp).reversed());
            recentActivity = recentActivity.stream().limit(limit).collect(Collectors.toList());

            return UserActivityResponse.builder()
                    .periodDays(7)
                    .totalLogins(recentHistory.size())
                    .successfulLogins(recentHistory.stream().filter(LoginHistory::getLoginSuccessful).count())
                    .failedLogins(recentHistory.stream().filter(h -> !h.getLoginSuccessful()).count())
                    .dailyActivity(new ArrayList<>())
                    .recentLogins(recentLogins)
                    .recentActivity(recentActivity)
                    .build();

        } catch (Exception e) {
            log.error("Error fetching recent logins", e);
            return UserActivityResponse.builder()
                    .periodDays(7)
                    .totalLogins(0)
                    .successfulLogins(0)
                    .failedLogins(0)
                    .dailyActivity(new ArrayList<>())
                    .recentLogins(new ArrayList<>())
                    .recentActivity(new ArrayList<>())
                    .build();
        }
    }

    // Generate user growth timeline.
    private List<UserStatsResponse.TimeSeriesData> generateUserGrowthTimeline(int days) {
        List<UserStatsResponse.TimeSeriesData> timeline = new ArrayList<>();
        
        List<User> allUsers = userRepository.findAll();
        LocalDateTime startDate = LocalDateTime.now().minusDays(days);
        
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM dd");
        DateTimeFormatter dayFormatter = DateTimeFormatter.ofPattern("EEE");

        for (int i = days - 1; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            LocalDateTime dayStart = date.atStartOfDay();
            LocalDateTime dayEnd = date.plusDays(1).atStartOfDay();

            // Count cumulative users up to this date
            long cumulativeUsers = allUsers.stream()
                    .filter(u -> u.getCreatedAt() != null && u.getCreatedAt().isBefore(dayEnd))
                    .count();

            // Count new users on this specific day
            long newUsers = allUsers.stream()
                    .filter(u -> u.getCreatedAt() != null && 
                            u.getCreatedAt().isAfter(dayStart) && 
                            u.getCreatedAt().isBefore(dayEnd))
                    .count();

            // Count active users (logged in within 30 days of this date)
            LocalDateTime activityThreshold = dayEnd.minusDays(30);
            long activeUsers = allUsers.stream()
                    .filter(u -> u.getLastLogin() != null && u.getLastLogin().isAfter(activityThreshold))
                    .count();

            timeline.add(UserStatsResponse.TimeSeriesData.builder()
                    .date(date.format(i < 7 ? dayFormatter : formatter))
                    .count(cumulativeUsers)
                    .newUsers(newUsers)
                    .activeUsers(activeUsers)
                    .build());
        }

        return timeline;
    }
}
