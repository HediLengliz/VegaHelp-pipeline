package com.vegaops.userservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChartDataResponse {
    private List<ChartDataPoint> data;
    private String chartType; // "pie", "bar", "donut", "line", "area"
    private String title;
    private Long total;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChartDataPoint {
        private String label;
        private Long value;
        private Double percentage;
        private String color; // Optional color for the data point
    }
}
