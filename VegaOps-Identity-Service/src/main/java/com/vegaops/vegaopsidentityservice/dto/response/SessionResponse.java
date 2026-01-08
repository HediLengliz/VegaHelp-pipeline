package com.vegaops.vegaopsidentityservice.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class SessionResponse {
    private String userId;
    private String username;
    private int activeSessionCount;
    private List<SessionInfo> sessions;

    @Data
    @Builder
    public static class SessionInfo {
        private String sessionId;
        private String deviceInfo;
        private String ipAddress;
        private String location;
        private LocalDateTime createdAt;
        private LocalDateTime lastActivity;
    }
}
