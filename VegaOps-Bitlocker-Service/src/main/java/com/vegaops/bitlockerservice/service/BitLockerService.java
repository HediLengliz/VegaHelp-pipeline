package com.vegaops.bitlockerservice.service;

import com.vegaops.bitlockerservice.domain.enums.AuditAction;
import com.vegaops.bitlockerservice.dto.response.BitLockerKeyResponse;
import com.vegaops.bitlockerservice.integration.msgraph.MsGraphBitlockerClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class BitLockerService {

    private final MsGraphBitlockerClient msGraphBitlockerClient;
    private final AuditService auditService;

    public BitLockerKeyResponse getBitLockerKeys(String computerName,
            String performedBy, String performedByName, String ipAddress) {

        log.info("Retrieving BitLocker recovery keys for computer={}", computerName);

        boolean success = false;
        int keysFound = 0;
        String errorMessage = null;
        BitLockerKeyResponse response;

        try {
            List<MsGraphBitlockerClient.RecoveryKeyResult> msKeys =
                    msGraphBitlockerClient.getRecoveryKeys(computerName);

            keysFound = msKeys.size();
            success = true;

            List<BitLockerKeyResponse.RecoveryKey> keys = msKeys.stream()
                    .map(k -> BitLockerKeyResponse.RecoveryKey.builder()
                            .keyId(k.keyId())
                            .recoveryPassword(k.recoveryPassword())
                            .createdDate(k.createdDate())
                            .build())
                    .collect(Collectors.toList());

            response = BitLockerKeyResponse.builder()
                    .success(true)
                    .computerName(computerName)
                    .keysFound(keysFound)
                    .message(keysFound > 0
                            ? "Found " + keysFound + " recovery key(s) in Azure AD"
                            : "No BitLocker recovery keys found for this device in Azure AD")
                    .recoveryKeys(keys)
                    .timestamp(LocalDateTime.now())
                    .build();

        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to retrieve BitLocker keys for {}: {}", computerName, errorMessage, e);

            response = BitLockerKeyResponse.builder()
                    .success(false)
                    .computerName(computerName)
                    .keysFound(0)
                    .error(errorMessage)
                    .timestamp(LocalDateTime.now())
                    .build();
        }

        AuditAction action = success
                ? (keysFound > 0 ? AuditAction.BITLOCKER_KEY_RETRIEVAL : AuditAction.BITLOCKER_KEY_NOT_FOUND)
                : AuditAction.BITLOCKER_LOOKUP_FAILED;

        auditService.logAction(action, computerName, performedBy, performedByName,
                ipAddress, success, keysFound, errorMessage,
                "BitLocker key retrieval for computer: " + computerName, null);

        return response;
    }
}
