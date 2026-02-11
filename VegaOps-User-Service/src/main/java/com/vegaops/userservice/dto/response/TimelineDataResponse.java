package com.vegaops.userservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TimelineDataResponse {
    private List<TimelinePoint> data;
    private String label;
    private String period; // "daily", "weekly", "monthly"

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TimelinePoint {
        private LocalDate date;
        private String dateLabel; // Formatted date for display
        private Long count;
        private String category; // Optional category for grouped data
    }
}
