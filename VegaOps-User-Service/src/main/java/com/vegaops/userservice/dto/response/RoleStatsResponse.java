package com.vegaops.userservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

// Response DTO for user role distribution statistics.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoleStatsResponse {

    private long totalUsers;
    private List<RoleCount> roleDistribution;
    private Map<String, Long> usersByRole;
    private List<RoleDetail> roleDetails;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoleCount {
        private String role;
        private long count;
        private double percentage;
        private String color;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoleDetail {
        private String role;
        private long totalCount;
        private long activeCount;
        private long inactiveCount;
        private long newThisMonth;
        private double percentageOfTotal;
    }
}
