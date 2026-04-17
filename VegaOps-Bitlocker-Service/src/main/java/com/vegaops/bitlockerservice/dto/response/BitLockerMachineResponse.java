package com.vegaops.bitlockerservice.dto.response;

import com.vegaops.bitlockerservice.entity.BitLockerMachine;
import com.vegaops.bitlockerservice.entity.enums.BitlockerStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BitLockerMachineResponse {

    private UUID id;
    private String computerName;
    private String userId;
    private String userName;
    private String userEmail;
    private String adUsername;
    private BitlockerStatus status;
    private LocalDateTime lastChecked;
    private LocalDateTime enabledAt;
    private LocalDateTime disabledAt;
    private String encryptionMethod;
    private Integer encryptionPercentage;
    private String protectedVolume;
    private String notes;
    private String companyId;
    private String superOpsAssetId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String createdBy;
    private String updatedBy;

    public static BitLockerMachineResponse fromEntity(BitLockerMachine machine) {
        return BitLockerMachineResponse.builder()
                .id(machine.getId())
                .computerName(machine.getComputerName())
                .userId(machine.getUserId())
                .userName(machine.getUserName())
                .userEmail(machine.getUserEmail())
                .adUsername(machine.getAdUsername())
                .status(machine.getStatus())
                .lastChecked(machine.getLastChecked())
                .enabledAt(machine.getEnabledAt())
                .disabledAt(machine.getDisabledAt())
                .encryptionMethod(machine.getEncryptionMethod())
                .encryptionPercentage(machine.getEncryptionPercentage())
                .protectedVolume(machine.getProtectedVolume())
                .notes(machine.getNotes())
                .companyId(machine.getCompanyId())
                .superOpsAssetId(machine.getSuperOpsAssetId())
                .createdAt(machine.getCreatedAt())
                .updatedAt(machine.getUpdatedAt())
                .createdBy(machine.getCreatedBy())
                .updatedBy(machine.getUpdatedBy())
                .build();
    }
}
