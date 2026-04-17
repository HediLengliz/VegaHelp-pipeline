package com.vegaops.bitlockerservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BitLockerKeyResponse {
    private boolean success;
    private String computerName;
    private int keysFound;
    private String message;
    private String error;
    private String source;
    private String recoveryKey;
    private String assetTag;
    private List<RecoveryKey> recoveryKeys;
    private LocalDateTime timestamp;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecoveryKey {
        private String recoveryPassword;
        private String createdDate;
        private String keyId;
    }
}
