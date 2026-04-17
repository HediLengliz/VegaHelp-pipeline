package com.vegaops.bitlockerservice.controller;

import com.vegaops.bitlockerservice.dto.response.AuditLogResponse;
import com.vegaops.bitlockerservice.dto.response.BitLockerStatsResponse;
import com.vegaops.bitlockerservice.service.BitLockerStatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/bitlocker/stats")
@RequiredArgsConstructor
@Tag(name = "BitLocker Statistics", description = "BitLocker statistics and analytics for dashboard")
public class BitLockerStatsController {

    private final BitLockerStatsService statsService;

    @GetMapping
    @Operation(summary = "Get aggregated BitLocker statistics")
    public ResponseEntity<BitLockerStatsResponse> getAggregatedStats() {
        return ResponseEntity.ok(statsService.getAggregatedStats());
    }

    @GetMapping("/total")
    @Operation(summary = "Get total machines with BitLocker records")
    public ResponseEntity<Long> getTotalMachinesWithBitLocker() {
        return ResponseEntity.ok(statsService.getTotalMachinesWithBitLocker());
    }

    @GetMapping("/enabled")
    @Operation(summary = "Get count of machines with BitLocker enabled")
    public ResponseEntity<Long> getBitLockerEnabled() {
        return ResponseEntity.ok(statsService.getBitLockerEnabled());
    }

    @GetMapping("/disabled")
    @Operation(summary = "Get count of machines with BitLocker disabled")
    public ResponseEntity<Long> getBitLockerDisabled() {
        return ResponseEntity.ok(statsService.getBitLockerDisabled());
    }

    @GetMapping("/keys-retrieved-today")
    @Operation(summary = "Get count of BitLocker keys retrieved today")
    public ResponseEntity<Long> getKeysRetrievedToday() {
        return ResponseEntity.ok(statsService.getKeysRetrievedToday());
    }

    @GetMapping("/keys-retrieved-this-week")
    @Operation(summary = "Get count of BitLocker keys retrieved this week")
    public ResponseEntity<Long> getKeysRetrievedThisWeek() {
        return ResponseEntity.ok(statsService.getKeysRetrievedThisWeek());
    }

    @GetMapping("/encryption-status")
    @Operation(summary = "Get encryption status distribution for charts")
    public ResponseEntity<Map<String, Long>> getEncryptionStatus() {
        return ResponseEntity.ok(statsService.getEncryptionStatusDistribution());
    }

    @GetMapping("/activity")
    @Operation(summary = "Get recent BitLocker activity")
    public ResponseEntity<List<AuditLogResponse>> getRecentActivity(
            @RequestParam(defaultValue = "7") int days) {
        return ResponseEntity.ok(statsService.getRecentActivity(days));
    }
}
