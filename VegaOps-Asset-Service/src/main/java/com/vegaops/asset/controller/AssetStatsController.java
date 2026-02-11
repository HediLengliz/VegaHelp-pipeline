package com.vegaops.asset.controller;

import com.vegaops.asset.service.AssetStatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/assets/stats")
@RequiredArgsConstructor
@Tag(name = "Asset Statistics", description = "Asset statistics and analytics endpoints for dashboard")
public class AssetStatsController {

    private final AssetStatsService assetStatsService;

    @GetMapping("/count")
    @Operation(summary = "Get total assets count")
    public ResponseEntity<Long> getTotalAssetsCount() {
        return ResponseEntity.ok(assetStatsService.getTotalAssetsCount());
    }

    @GetMapping("/by-platform")
    @Operation(summary = "Get assets grouped by platform")
    public ResponseEntity<Map<String, Long>> getAssetsByPlatform() {
        return ResponseEntity.ok(assetStatsService.getAssetsByPlatform());
    }

    @GetMapping("/by-status")
    @Operation(summary = "Get assets grouped by status")
    public ResponseEntity<Map<String, Long>> getAssetsByStatus() {
        return ResponseEntity.ok(assetStatsService.getAssetsByStatus());
    }

    @GetMapping("/by-client")
    @Operation(summary = "Get assets grouped by client")
    public ResponseEntity<Map<String, Long>> getAssetsByClient() {
        return ResponseEntity.ok(assetStatsService.getAssetsByClient());
    }

    @GetMapping("/added-this-month")
    @Operation(summary = "Get count of assets added this month")
    public ResponseEntity<Long> getAssetsAddedThisMonth() {
        return ResponseEntity.ok(assetStatsService.getAssetsAddedThisMonth());
    }
}
