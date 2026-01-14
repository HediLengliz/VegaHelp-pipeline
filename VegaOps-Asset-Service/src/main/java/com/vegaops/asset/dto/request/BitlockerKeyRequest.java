package com.vegaops.asset.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class BitlockerKeyRequest {

    @NotNull(message = "Asset ID is required")
    private UUID assetId;

    @NotBlank(message = "Recovery Key ID is required")
    private String recoveryKeyId;

    @NotBlank(message = "Recovery Key is required")
    private String recoveryKey;

    private String volumeId;
    private String volumeLetter;
    private String encryptionMethod;
    private String backupSource;
}