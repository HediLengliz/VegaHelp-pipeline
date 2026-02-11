package com.vegaops.bitlockerservice.controller;

import com.vegaops.bitlockerservice.service.BitLockerStatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/bitlocker/stats")
@RequiredArgsConstructor
@Tag(name = "BitLocker Statistics", description = "BitLocker statistics and analytics endpoints for dashboard")
public class BitLockerStatsController {

    private final BitLockerStatsService bitLockerStatsService;

    @GetMapping("/total")
    @Operation(summary = "Get total machines with BitLocker records")
    public ResponseEntity<Long> getTotalMachinesWithBitLocker() {
        return ResponseEntity.ok(bitLockerStatsService.getTotalMachinesWithBitLocker());
    }

    @GetMapping("/enabled")
    @Operation(summary = "Get count of machines with BitLocker enabled")
    public ResponseEntity<Long> getBitLockerEnabled() {
        return ResponseEntity.ok(bitLockerStatsService.getBitLockerEnabled());
    }

    @GetMapping("/disabled")
    @Operation(summary = "Get count of machines with BitLocker disabled")
    public ResponseEntity<Long> getBitLockerDisabled() {
        return ResponseEntity.ok(bitLockerStatsService.getBitLockerDisabled());
    }

    @GetMapping("/keys-retrieved-today")
    @Operation(summary = "Get count of BitLocker keys retrieved today")
    public ResponseEntity<Long> getKeysRetrievedToday() {
        return ResponseEntity.ok(bitLockerStatsService.getKeysRetrievedToday());
    }

    @GetMapping("/keys-retrieved-this-week")
    @Operation(summary = "Get count of BitLocker keys retrieved this week")
    public ResponseEntity<Long> getKeysRetrievedThisWeek() {
        return ResponseEntity.ok(bitLockerStatsService.getKeysRetrievedThisWeek());
    }
}
