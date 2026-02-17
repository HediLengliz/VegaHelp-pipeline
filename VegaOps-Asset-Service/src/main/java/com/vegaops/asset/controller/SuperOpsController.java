package com.vegaops.asset.controller;

import com.vegaops.asset.integration.superops.SuperOpsAssetClient;
import com.vegaops.asset.integration.superops.dto.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

// Controller for SuperOps.ai Asset Integration
@RestController
@RequestMapping("/superops")
@RequiredArgsConstructor
@Tag(name = "SuperOps Integration", description = "Endpoints for SuperOps.ai asset and service catalog integration")
@Slf4j
public class SuperOpsController {

    private final SuperOpsAssetClient superOpsAssetClient;
    private final com.vegaops.asset.service.AssetService assetService;

    // Check if SuperOps integration is enabled
    @GetMapping("/status")
    @Operation(summary = "Check SuperOps integration status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        boolean enabled = superOpsAssetClient.isEnabled();
        return ResponseEntity.ok(Map.of(
                "enabled", enabled,
                "message",
                enabled ? "SuperOps integration is active" : "SuperOps integration is disabled or not configured"));
    }

    // Get list of assets from SuperOps
    @GetMapping("/assets")
    @Operation(summary = "Get assets from SuperOps", description = "Fetch list of assets from SuperOps.ai platform")
    public ResponseEntity<SuperOpsAssetListResponse> getAssets(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize) {
        log.info("Fetching assets from SuperOps - page: {}, pageSize: {}", page, pageSize);
        SuperOpsAssetListResponse response = superOpsAssetClient.getAssetList(page, pageSize);
        return ResponseEntity.ok(response);
    }

    // Get single asset by ID from SuperOps
    @GetMapping("/assets/{assetId}")
    @Operation(summary = "Get asset by ID from SuperOps", description = "Fetch a specific asset from SuperOps.ai by its ID")
    public ResponseEntity<SuperOpsAsset> getAsset(@PathVariable String assetId) {
        log.info("Fetching asset {} from SuperOps", assetId);
        SuperOpsAsset asset = superOpsAssetClient.getAsset(assetId);
        if (asset == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(asset);
    }

    // Lookup asset by logged-in user (AD Account)
    @GetMapping("/assets/lookup/user/{username}")
    @Operation(summary = "Lookup asset by user", description = "Find a SuperOps asset by the logged-in user's account name")
    public ResponseEntity<SuperOpsAsset> getAssetByUser(@PathVariable String username) {
        log.info("Looking up asset for user {} from SuperOps", username);
        SuperOpsAsset asset = superOpsAssetClient.findAssetByLoggedInUser(username);
        if (asset == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(asset);
    }

    // Get full asset detail from SuperOps (basic info + hardware + disk + software)
    @GetMapping("/assets/{assetId}/full")
    @Operation(summary = "Get full asset detail from SuperOps", description = "Fetch comprehensive asset detail including hardware summary (CPU, Memory, Disk, Network), disk performance details, and installed software list")
    public ResponseEntity<SuperOpsAssetFullDetail> getAssetFullDetail(@PathVariable String assetId) {
        log.info("Fetching full asset detail {} from SuperOps", assetId);
        SuperOpsAssetFullDetail detail = superOpsAssetClient.getAssetFullDetail(assetId);
        if (detail == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(detail);
    }

    // Get asset hardware summary (CPU, Memory, Disk volumes, Network interfaces)
    @GetMapping("/assets/{assetId}/summary")
    @Operation(summary = "Get asset hardware summary from SuperOps", description = "Fetch hardware details: CPU, Memory, Disk volumes, Network interfaces, and last user log")
    public ResponseEntity<SuperOpsAssetSummary> getAssetSummary(@PathVariable String assetId) {
        log.info("Fetching asset summary for {} from SuperOps", assetId);
        SuperOpsAssetSummary summary = superOpsAssetClient.getAssetSummary(assetId);
        if (summary == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(summary);
    }

    // Get asset disk/volume details with performance metrics
    @GetMapping("/assets/{assetId}/disks")
    @Operation(summary = "Get asset disk details from SuperOps", description = "Fetch detailed disk/volume information including performance metrics (read/write speed, active time, usage)")
    public ResponseEntity<List<SuperOpsAssetDiskDetail>> getAssetDiskDetails(@PathVariable String assetId) {
        log.info("Fetching disk details for {} from SuperOps", assetId);
        List<SuperOpsAssetDiskDetail> details = superOpsAssetClient.getAssetDiskDetails(assetId);
        return ResponseEntity.ok(details);
    }

    // Get installed software list for an asset
    @GetMapping("/assets/{assetId}/software")
    @Operation(summary = "Get installed software from SuperOps", description = "Fetch paginated list of installed software on an asset")
    public ResponseEntity<SuperOpsSoftwareListResponse> getAssetSoftwareList(
            @PathVariable String assetId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "100") int pageSize) {
        log.info("Fetching software list for {} from SuperOps - page: {}, pageSize: {}", assetId, page, pageSize);
        SuperOpsSoftwareListResponse response = superOpsAssetClient.getAssetSoftwareList(assetId, page, pageSize);
        return ResponseEntity.ok(response);
    }

    // Get service catalog items from SuperOps
    @GetMapping("/service-catalog")
    @Operation(summary = "Get service catalog items", description = "Fetch list of service catalog items from SuperOps.ai")
    public ResponseEntity<List<SuperOpsServiceCatalogItem>> getServiceCatalogItems(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "50") int pageSize) {
        log.info("Fetching service catalog items from SuperOps - page: {}, pageSize: {}", page, pageSize);
        List<SuperOpsServiceCatalogItem> items = superOpsAssetClient.getServiceCatalogItemList(page, pageSize);
        return ResponseEntity.ok(items);
    }

    // Get service categories from SuperOps
    @GetMapping("/service-categories")
    @Operation(summary = "Get service categories", description = "Fetch list of service categories from SuperOps.ai")
    public ResponseEntity<List<Map<String, String>>> getServiceCategories() {
        log.info("Fetching service categories from SuperOps");
        List<Map<String, String>> categories = superOpsAssetClient.getServiceCategoryList();
        return ResponseEntity.ok(categories);
    }

    // Sync assets from SuperOps to local database
    @PostMapping("/sync/assets")
    @Operation(summary = "Sync assets from SuperOps", description = "Import/sync assets from SuperOps.ai to the local asset database")
    public ResponseEntity<Map<String, Object>> syncAssets(
            @RequestHeader(value = "X-User-Id", defaultValue = "system") String userId,
            @RequestHeader(value = "X-User-Name", defaultValue = "System Sync") String userName) {
        log.info("Triggering asset sync from SuperOps - User: {}", userName);

        try {
            assetService.syncWithSuperOps(userId, userName);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Asset synchronization started/completed successfully."));
        } catch (Exception e) {
            log.error("Failed to sync assets from SuperOps: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }

    // Get asset dashboard data (composite: basic + summary + disks + live metrics)
    @GetMapping("/assets/{assetId}/dashboard")
    @Operation(summary = "Get asset dashboard data", description = "Fetch composite dashboard data: basic info, hardware summary, disk performance, and live metrics. Cached for fast polling.")
    public ResponseEntity<AssetDashboardResponse> getAssetDashboard(@PathVariable String assetId) {
        log.debug("Fetching dashboard data for asset {}", assetId);
        AssetDashboardResponse response = superOpsAssetClient.getAssetDashboard(assetId);
        if (response == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(response);
    }

    // Get live performance metrics for an asset
    @GetMapping("/assets/{assetId}/live-metrics")
    @Operation(summary = "Get live metrics from asset", description = "Execute live metrics script on asset and return CPU, RAM, disk I/O, network, and process data")
    public ResponseEntity<AssetLiveMetrics> getAssetLiveMetrics(@PathVariable String assetId) {
        log.info("Fetching live metrics for asset {}", assetId);
        AssetLiveMetrics metrics = superOpsAssetClient.getAssetLiveMetrics(assetId);
        if (metrics == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(metrics);
    }

    // Run a script on a SuperOps asset
    @PostMapping("/assets/{assetId}/run-script/{scriptId}")
    @Operation(summary = "Run script on asset", description = "Execute a specific SuperOps script on an asset with optional arguments")
    public ResponseEntity<String> runScript(
            @PathVariable String assetId,
            @PathVariable String scriptId,
            @RequestBody(required = false) Map<String, String> arguments) {
        log.info("Request to run script {} on asset {} with args: {}", scriptId, assetId, arguments);
        String response = superOpsAssetClient.executeScript(assetId, scriptId, arguments);
        if (response == null) {
            return ResponseEntity.internalServerError().body("Failed to trigger script execution");
        }
        return ResponseEntity.ok(response);
    }
}
