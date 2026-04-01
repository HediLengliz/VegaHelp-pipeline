package com.vegaops.asset.integration.superops;

import com.vegaops.asset.dto.response.AssetResponse;
import com.vegaops.asset.entity.Asset;
import com.vegaops.asset.repository.AssetRepository;
import com.vegaops.asset.service.AssetService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/superops/assets")
@RequiredArgsConstructor
@Slf4j
public class SuperOpsAssetController {

    private final SuperOpsAssetClient superOpsAssetClient;
    private final SuperOpsAssetSyncService syncService;
    private final AssetRepository assetRepository;
    private final AssetService assetService;

    @Value("${integration.superops.portal-hw-url:http://localhost:3099}")
    private String portalHwUrl;

    /**
     * Lookup asset by user (username or email).
     * Used by "My Device" page to find the asset assigned to the logged-in user.
     * Checks both assignedUserName and SuperOps synced fields.
     */
    @GetMapping("/lookup/user/{username}")
    public ResponseEntity<Asset> lookupAssetByUser(@PathVariable String username) {
        log.info("Looking up asset for user: {}", username);
        List<Asset> assets = assetRepository.findAssetsByUser(username);
        
        if (assets.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        // Return the first match (most likely intended asset)
        // Ideally we could sort by "lastSeen" or "status=ACTIVE" if multiple exist
        return ResponseEntity.ok(assets.get(0));
    }

    /**
     * Trigger a full sync of all SuperOps assets into the local DB.
     * POST /superops/assets/sync
     */
    @PostMapping("/sync")
    public ResponseEntity<Map<String, Object>> syncAll() {
        log.info("[SuperOps-Asset] Manual sync triggered");
        Map<String, Object> result = syncService.syncAll();
        return ResponseEntity.ok(result);
    }

    /**
     * Trigger hardware enrichment for assets that have a SuperOps ID but no CPU data yet.
     * Uses the single-asset getAsset query — useful when list query doesn't support hardware fields.
     * POST /superops/assets/sync/hardware?limit=100
     */
    @PostMapping("/sync/hardware")
    public ResponseEntity<Map<String, Object>> syncHardware(
            @RequestParam(defaultValue = "100") int limit) {
        log.info("[SuperOps-Asset] Manual hardware enrichment triggered (limit={})", limit);
        Map<String, Object> result = syncService.syncHardwareEnrichment(limit);
        return ResponseEntity.ok(result);
    }

    /**
     * Sync CPU, GPU, RAM and physical drive specs from the portal-hardware.js service.
     * Requires: cd superops-agent && node portal-hardware.js
     * POST /superops/assets/sync/portal-hardware?limit=500
     */
    @PostMapping("/sync/portal-hardware")
    public ResponseEntity<Map<String, Object>> syncPortalHardware(
            @RequestParam(defaultValue = "500") int limit) {
        log.info("[SuperOps-Asset] Portal hardware sync triggered (limit={})", limit);
        Map<String, Object> result = syncService.syncPortalHardware(limit);
        return ResponseEntity.ok(result);
    }

    /**
     * Get all locally-synced assets for a given SuperOps client (company).
     * GET /superops/assets/by-client/{superOpsClientId}
     */
    @GetMapping("/by-client/{superOpsClientId}")
    public ResponseEntity<Map<String, Object>> getAssetsByClient(@PathVariable String superOpsClientId) {
        List<AssetResponse> responses = assetService.getAssetsBySuperOpsClientId(superOpsClientId);
        return ResponseEntity.ok(Map.of(
                "assets", responses,
                "total", responses.size(),
                "superOpsClientId", superOpsClientId
        ));
    }

    /** Shows whether hardware fields are currently enabled in the list query. */
    @GetMapping("/debug/hardware-status")
    public ResponseEntity<Map<String, Object>> hardwareStatus() {
        return ResponseEntity.ok(Map.of(
                "hardwareFieldsEnabled", superOpsAssetClient.isHardwareFieldsEnabled(),
                "enabled", superOpsAssetClient.isEnabled()
        ));
    }

    /** Debug: raw getAsset response for a single asset — reveals hardware field availability. */
    @GetMapping("/debug/hardware/{assetId}")
    public ResponseEntity<String> debugHardware(@PathVariable String assetId) {
        return ResponseEntity.ok(superOpsAssetClient.debugGetAsset(assetId));
    }

    /**
     * Full SuperOps asset detail including hardware/live metrics — for the hardware dashboard page.
     * superOpsId = the SuperOps-side asset ID (e.g. "1234567890123456789")
     */
    @GetMapping("/{superOpsId}/full")
    public ResponseEntity<Map<String, Object>> getAssetFull(@PathVariable String superOpsId) {
        return ResponseEntity.ok(superOpsAssetClient.getFullAssetDetail(superOpsId));
    }

    /**
     * Live hardware data from the SuperOps portal via Puppeteer proxy.
     * Requires portal-hardware.js to be running (npm run hardware in superops-agent/).
     *
     * GET /superops/assets/{superOpsId}/hardware?section=all|memory|disk|cpu|network&windows=false
     */
    @GetMapping("/{superOpsId}/hardware")
    public ResponseEntity<Object> getPortalHardware(
            @PathVariable String superOpsId,
            @RequestParam(defaultValue = "all") String section,
            @RequestParam(defaultValue = "false") boolean windows) {
        try {
            String url = portalHwUrl + "/hardware/" + superOpsId + "/" + section + "?windows=" + windows;
            WebClient client = WebClient.builder().baseUrl(portalHwUrl).build();
            Object result = client.get()
                    .uri("/hardware/{id}/{section}?windows={w}", superOpsId, section, windows)
                    .retrieve()
                    .bodyToMono(Object.class)
                    .timeout(Duration.ofSeconds(15))
                    .onErrorReturn(Map.of("error", "portal-hardware proxy unavailable — run: cd superops-agent && npm run hardware"))
                    .block();
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.ok(Map.of("error", "portal-hardware proxy error: " + e.getMessage()));
        }
    }

    /** Check if the Puppeteer portal proxy is running and logged in. */
    @GetMapping("/hardware/health")
    public ResponseEntity<Object> portalHardwareHealth() {
        try {
            WebClient client = WebClient.builder().baseUrl(portalHwUrl).build();
            Object result = client.get().uri("/health")
                    .retrieve()
                    .bodyToMono(Object.class)
                    .timeout(Duration.ofSeconds(5))
                    .onErrorReturn(Map.of("ok", false, "error", "proxy not running"))
                    .block();
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.ok(Map.of("ok", false, "error", e.getMessage()));
        }
    }

    /** Raw GraphQL debug — reveals exact field names SuperOps returns for assets. */
    @GetMapping("/debug/raw")
    public ResponseEntity<String> debugRaw() {
        if (!superOpsAssetClient.isEnabled()) {
            return ResponseEntity.ok("{\"error\":\"SuperOps integration disabled\"}");
        }
        // Fetch just 1 asset with all fields for inspection
        var assets = superOpsAssetClient.getAllAssets();
        if (assets.isEmpty()) return ResponseEntity.ok("{\"assets\":[]}");
        try {
            com.fasterxml.jackson.databind.ObjectMapper om = new com.fasterxml.jackson.databind.ObjectMapper();
            return ResponseEntity.ok(om.writeValueAsString(Map.of("sample", assets.get(0))));
        } catch (Exception e) {
            return ResponseEntity.ok("{\"error\":\"" + e.getMessage() + "\"}");
        }
    }
}
