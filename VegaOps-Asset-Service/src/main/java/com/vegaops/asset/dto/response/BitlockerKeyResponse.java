package com.vegaops.asset.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class BitlockerKeyResponse {
    private UUID id;
    private UUID assetId;
    private String assetTag;
    private String hostname;
    private String recoveryKeyId;
    private String recoveryKey; // Only returned when explicitly requested
    private String volumeLetter;
    private String encryptionMethod;
    private LocalDateTime keyBackupDate;
    private String backupSource;
    private int accessCount;
    private LocalDateTime lastAccessedAt;
}