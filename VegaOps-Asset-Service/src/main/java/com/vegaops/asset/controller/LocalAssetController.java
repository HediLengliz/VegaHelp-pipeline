package com.vegaops.asset.controller;

import com.vegaops.asset.dto.request.LocalAssetSyncRequest;
import com.vegaops.asset.service.LocalAssetSyncService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/local-assets")
@RequiredArgsConstructor
@Slf4j
public class LocalAssetController {

    private final LocalAssetSyncService syncService;

    @PostMapping("/sync")
    public ResponseEntity<Map<String, Object>> syncLocalAsset(
            @RequestBody LocalAssetSyncRequest request,
            @RequestHeader(value = "X-Client-Secret", required = false) String secret) {
        
        // Basic security check (can be enhanced)
        // if (!"optional-client-secret".equals(secret)) return ResponseEntity.status(403).build();

        log.info("Received local asset sync for hostname: {}, user: {}", request.getHostname(), request.getUsername());
        Map<String, Object> result = syncService.processLocalAsset(request);
        return ResponseEntity.ok(result);
    }
}
