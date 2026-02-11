package com.vegaops.userservice.controller;

import com.vegaops.userservice.dto.response.ApiResponse;
import com.vegaops.userservice.dto.response.RoleStatsResponse;
import com.vegaops.userservice.dto.response.UserActivityResponse;
import com.vegaops.userservice.dto.response.UserStatsResponse;
import com.vegaops.userservice.service.UserStatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

// User Statistics Controller - Analytics and reporting endpoints for user management. Endpoints: - GET /users/stats - O...
@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
@Tag(name = "User Statistics", description = "User analytics and statistics endpoints")
@SecurityRequirement(name = "bearerAuth")
public class UserStatsController {

    private final UserStatsService userStatsService;

    // Get overall user statistics. Includes total users, active users, new users, growth rates, etc.
    @GetMapping("/stats")
    @Operation(summary = "Get user statistics", description = "Get overall user statistics including counts, growth rates, and distributions")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager', 'itSupport')")
    public ResponseEntity<ApiResponse<UserStatsResponse>> getUserStats() {
        UserStatsResponse stats = userStatsService.getUserStats();
        return ResponseEntity.ok(ApiResponse.success(stats));
    }

    // Get user statistics grouped by role.
    @GetMapping("/stats/by-role")
    @Operation(summary = "Get users by role statistics", description = "Get user distribution by role with counts and percentages")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager', 'itSupport')")
    public ResponseEntity<ApiResponse<RoleStatsResponse>> getUsersByRoleStats() {
        RoleStatsResponse stats = userStatsService.getUsersByRoleStats();
        return ResponseEntity.ok(ApiResponse.success(stats));
    }

    // Get user activity timeline. Shows login activity, registrations over time.
    @GetMapping("/stats/activity")
    @Operation(summary = "Get user activity timeline", description = "Get user login activity and registration data over time")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager', 'itSupport')")
    public ResponseEntity<ApiResponse<UserActivityResponse>> getUserActivityTimeline(
            @Parameter(description = "Number of days to include in the timeline")
            @RequestParam(defaultValue = "30") int days) {
        UserActivityResponse activity = userStatsService.getUserActivityTimeline(days);
        return ResponseEntity.ok(ApiResponse.success(activity));
    }

    // Get recent login history.
    @GetMapping("/recent-logins")
    @Operation(summary = "Get recent logins", description = "Get recent login history with user details")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager', 'itSupport')")
    public ResponseEntity<ApiResponse<UserActivityResponse>> getRecentLogins(
            @Parameter(description = "Maximum number of results to return")
            @RequestParam(defaultValue = "10") int limit) {
        UserActivityResponse recentLogins = userStatsService.getRecentLogins(limit);
        return ResponseEntity.ok(ApiResponse.success(recentLogins));
    }
}
