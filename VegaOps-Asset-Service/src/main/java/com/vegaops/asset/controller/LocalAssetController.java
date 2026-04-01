package com.vegaops.asset.controller;

import com.vegaops.asset.dto.request.LocalAssetSyncRequest;
import com.vegaops.asset.entity.Asset;
import com.vegaops.asset.repository.AssetRepository;
import com.vegaops.asset.service.AssetService;
import com.vegaops.asset.service.LocalAssetSyncService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/local-assets")
@RequiredArgsConstructor
@Slf4j
public class LocalAssetController {

    private final LocalAssetSyncService syncService;
    private final AssetRepository       assetRepository;
    private final AssetService          assetService;

    // Endpoint for the VegaOps Device Agent to sync hardware info
    @PostMapping("/sync")
    public ResponseEntity<Map<String, Object>> syncLocalAsset(
            @RequestBody LocalAssetSyncRequest request,
            @RequestHeader(value = "X-Client-Secret", required = false) String secret) {

        log.info("Local asset sync — hostname: {}, user: {}, agent: {}",
                 request.getHostname(), request.getUsername(), request.getAgentVersion());
        Map<String, Object> result = syncService.processLocalAsset(request);
        return ResponseEntity.ok(result);
    }

    // Endpoint for users to retrieve their own hardware info based on JWT claims
    @GetMapping("/my-hardware")
    public ResponseEntity<?> getMyHardware(@AuthenticationPrincipal Jwt jwt) {
        if (jwt == null) return ResponseEntity.status(401).build();

        // Try preferred_username, then sub claim
        String username = jwt.getClaimAsString("preferred_username");
        if (username == null || username.isBlank())
            username = jwt.getClaimAsString("sub");

        log.debug("my-hardware request for user: {}", username);

        List<Asset> assets = assetRepository.findAssetsByUser(username);
        if (assets.isEmpty()) {
            return ResponseEntity.ok(Map.of("found", false, "message",
                    "No device synced yet. Install and run the VegaOps Device Agent."));
        }

        Asset asset = assets.get(0);
        return ResponseEntity.ok(Map.of(
            "found",    true,
            "asset",    assetService.getAsset(asset.getId()),
            "lastSeen", asset.getLastSeenDate() != null ? asset.getLastSeenDate().toString() : ""
        ));
    }
}
