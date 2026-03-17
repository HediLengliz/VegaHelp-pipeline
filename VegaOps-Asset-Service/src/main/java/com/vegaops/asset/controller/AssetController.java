package com.vegaops.asset.controller;

import com.vegaops.asset.dto.request.AssignAssetRequest;
import com.vegaops.asset.dto.request.CreateAssetRequest;
import com.vegaops.asset.dto.request.UpdateAssetRequest;
import com.vegaops.asset.dto.response.AssetResponse;
import com.vegaops.asset.dto.response.AssetStatsResponse;
import com.vegaops.asset.entity.AssetHistory;
import com.vegaops.asset.entity.enums.AssetStatus;
import com.vegaops.asset.entity.enums.AssetType;
import com.vegaops.asset.service.AssetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/assets")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Asset Management", description = "IT Asset Inventory, Classification, and Lifecycle Management APIs")
@SecurityRequirement(name = "bearer-jwt")
public class AssetController {

        private final AssetService assetService;

        // CREATE OPERATIONS
        @PostMapping
        @Operation(summary = "Create new IT asset", description = """
                        Register a new IT asset in the inventory system.

                        **Features:**
                        - Auto-generates asset tag if not provided (e.g., LT000001 for laptops)
                        - Validates serial number uniqueness
                        - Supports full hardware classification (CPU, RAM, Storage, GPU, Battery)
                        - Records creation audit trail

                        **Asset Types:** LAPTOP, DESKTOP, SERVER, VIRTUAL_MACHINE, WORKSTATION, TABLET, MOBILE, PRINTER, NETWORK_DEVICE, MONITOR, PERIPHERAL
                        """)
        @ApiResponses({
                        @ApiResponse(responseCode = "201", description = "Asset created successfully", content = @Content(schema = @Schema(implementation = AssetResponse.class))),
                        @ApiResponse(responseCode = "400", description = "Invalid request data or validation error"),
                        @ApiResponse(responseCode = "409", description = "Asset tag or serial number already exists"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing JWT token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - Insufficient permissions")
        })
        @PreAuthorize("hasAnyRole('HELPDESK_ADMIN', 'IT_ADMIN', 'ASSET_MANAGER')")
        public ResponseEntity<AssetResponse> createAsset(
                        @Parameter(description = "Asset details", required = true) @Valid @RequestBody CreateAssetRequest request,
                        @RequestHeader(value = "X-User-Id", defaultValue = "system") String userId,
                        @RequestHeader(value = "X-User-Name", defaultValue = "System") String userName,
                        HttpServletRequest httpRequest) {

                log.info("Creating asset: {} by user: {} from IP: {}",
                                request.getHostname(), userName, httpRequest.getRemoteAddr());

                AssetResponse response = assetService.createAsset(request, userId, userName);
                return ResponseEntity.status(HttpStatus.CREATED).body(response);
        }

        // READ - SINGLE ASSET
        @GetMapping("/{id}")
        @Operation(summary = "Get asset by ID", description = "Retrieve complete asset details by its unique identifier (UUID)")
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Asset found", content = @Content(schema = @Schema(implementation = AssetResponse.class))),
                        @ApiResponse(responseCode = "404", description = "Asset not found"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized")
        })
        public ResponseEntity<AssetResponse> getAsset(
                        @Parameter(description = "Asset UUID", required = true, example = "550e8400-e29b-41d4-a716-446655440000") @PathVariable UUID id) {
                return ResponseEntity.ok(assetService.getAsset(id));
        }

        @GetMapping("/tag/{assetTag}")
        @Operation(summary = "Get asset by asset tag", description = "Retrieve asset details using the human-readable asset tag (e.g., LT000001)")
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Asset found"),
                        @ApiResponse(responseCode = "404", description = "Asset not found with given tag")
        })
        public ResponseEntity<AssetResponse> getAssetByTag(
                        @Parameter(description = "Asset tag", required = true, example = "LT000001") @PathVariable String assetTag) {
                return ResponseEntity.ok(assetService.getAssetByTag(assetTag));
        }

        @GetMapping("/hostname/{hostname}")
        @Operation(summary = "Get asset by hostname", description = "Retrieve asset details using the device hostname")
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Asset found"),
                        @ApiResponse(responseCode = "404", description = "Asset not found with given hostname")
        })
        public ResponseEntity<List<AssetResponse>> getAssetByHostname(
                        @Parameter(description = "Device hostname", required = true, example = "LAPTOP-HR-001") @PathVariable String hostname) {
                return ResponseEntity.ok(assetService.getAssetByHostname(hostname));
        }

        @GetMapping("/serial/{serialNumber}")
        @Operation(summary = "Get asset by serial number", description = "Retrieve asset details using the manufacturer serial number")
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Asset found"),
                        @ApiResponse(responseCode = "404", description = "Asset not found with given serial number")
        })
        public ResponseEntity<AssetResponse> getAssetBySerialNumber(
                        @Parameter(description = "Device serial number", required = true, example = "5CG0123ABC") @PathVariable String serialNumber) {
                return ResponseEntity.ok(assetService.getAssetBySerialNumber(serialNumber));
        }

        // READ - LIST ASSETS (Paginated)
        @GetMapping
        @Operation(summary = "Get all assets", description = """
                        Retrieve paginated list of all IT assets in the inventory.

                        **Role-Based Access:**
                        - USER: Returns only assets assigned to the authenticated user
                        - IT_SUPPORT/ADMIN/SUPER_ADMIN: Returns all assets in the system

                        **Pagination:** Default 20 items per page, sorted by creation date (newest first)
                        """)
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Assets retrieved successfully", content = @Content(schema = @Schema(implementation = Page.class)))
        })
        public ResponseEntity<Page<AssetResponse>> getAllAssets(
                        @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
                        @RequestHeader(value = "X-User-Id", defaultValue = "system") String userId,
                        @RequestHeader(value = "X-User-Role", defaultValue = "USER") String userRole) {

                // Role-based filtering (Gateway already validated the role)
                if ("USER".equals(userRole)) {
                        // Regular users can only see their own assets
                        log.info("User {} (role: USER) requesting assets - filtering by userId", userId);
                        return ResponseEntity.ok(assetService.getAssetsByUser(userId, pageable));
                } else {
                        // Admins and IT support can see all assets
                        log.info("User {} (role: {}) requesting all assets", userId, userRole);
                        return ResponseEntity.ok(assetService.getAllAssets(pageable));
                }
        }

        @GetMapping("/all")
        @Operation(summary = "Get all assets (cached)", description = "Returns complete asset list from Redis cache. Cache miss triggers a DB load and caches the result for 10 minutes.")
        public ResponseEntity<List<AssetResponse>> getAllAssetsCached(
                        @RequestHeader(value = "X-User-Role", defaultValue = "USER") String userRole) {
                if ("USER".equals(userRole)) {
                        return ResponseEntity.ok(List.of()); // users use /my-assets
                }
                return ResponseEntity.ok(assetService.getAllAssetsList());
        }

        @GetMapping("/my-assets")
        @Operation(summary = "Get my assigned assets", description = "Retrieve all assets assigned to the currently authenticated user")
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "User assets retrieved successfully")
        })
        public ResponseEntity<Page<AssetResponse>> getMyAssets(
                        @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
                        @RequestHeader(value = "X-User-Id", defaultValue = "system") String userId) {

                log.info("User {} requesting their own assets", userId);
                return ResponseEntity.ok(assetService.getAssetsByUser(userId, pageable));
        }

        @GetMapping("/search")
        @Operation(summary = "Search assets", description = """
                        Full-text search across multiple asset fields.

                        **Searchable fields:** hostname, asset tag, serial number, manufacturer, model, assigned user
                        """)
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Search results returned")
        })
        public ResponseEntity<Page<AssetResponse>> searchAssets(
                        @Parameter(description = "Search query", required = true, example = "Dell Latitude") @RequestParam String query,
                        @PageableDefault(size = 20) Pageable pageable) {
                return ResponseEntity.ok(assetService.searchAssets(query, pageable));
        }

        @GetMapping("/type/{type}")
        @Operation(summary = "Get assets by type", description = "Filter assets by asset type (LAPTOP, DESKTOP, SERVER, etc.)")
        public ResponseEntity<Page<AssetResponse>> getAssetsByType(
                        @Parameter(description = "Asset type", required = true, example = "LAPTOP") @PathVariable AssetType type,
                        @PageableDefault(size = 20) Pageable pageable) {
                return ResponseEntity.ok(assetService.getAssetsByType(type, pageable));
        }

        @GetMapping("/status/{status}")
        @Operation(summary = "Get assets by status", description = "Filter assets by status (ACTIVE, DEPLOYED, IN_STOCK, MAINTENANCE, RETIRED, etc.)")
        public ResponseEntity<Page<AssetResponse>> getAssetsByStatus(
                        @Parameter(description = "Asset status", required = true, example = "DEPLOYED") @PathVariable AssetStatus status,
                        @PageableDefault(size = 20) Pageable pageable) {
                return ResponseEntity.ok(assetService.getAssetsByStatus(status, pageable));
        }

        @GetMapping("/user/{userId}")
        @Operation(summary = "Get assets assigned to user", description = """
                        Retrieve all assets currently assigned to a specific user.

                        **Role-Based Access:**
                        - USER: Can only query their own assets (userId must match authenticated user)
                        - IT_SUPPORT/ADMIN/SUPER_ADMIN: Can query any user's assets
                        """)
        public ResponseEntity<Page<AssetResponse>> getAssetsByUser(
                        @Parameter(description = "User ID (Keycloak subject)", required = true) @PathVariable String userId,
                        @PageableDefault(size = 20) Pageable pageable,
                        @RequestHeader(value = "X-User-Id", defaultValue = "system") String requestingUserId,
                        @RequestHeader(value = "X-User-Role", defaultValue = "USER") String userRole) {

                // Role-based access control (Gateway already validated the role)
                if ("USER".equals(userRole) && !userId.equals(requestingUserId)) {
                        log.warn("User {} (role: USER) attempted to access assets of user {}", requestingUserId,
                                        userId);
                        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
                }

                return ResponseEntity.ok(assetService.getAssetsByUser(userId, pageable));
        }

        @GetMapping("/department/{department}")
        @Operation(summary = "Get assets by department", description = "Retrieve all assets assigned to a specific department")
        public ResponseEntity<Page<AssetResponse>> getAssetsByDepartment(
                        @Parameter(description = "Department name", required = true, example = "IT") @PathVariable String department,
                        @PageableDefault(size = 20) Pageable pageable) {
                return ResponseEntity.ok(assetService.getAssetsByDepartment(department, pageable));
        }

        @GetMapping("/assigned")
        @Operation(summary = "Get all assigned assets", description = "Retrieve all assets that are currently assigned to users")
        public ResponseEntity<Page<AssetResponse>> getAssignedAssets(
                        @PageableDefault(size = 20) Pageable pageable) {
                return ResponseEntity.ok(assetService.getAssignedAssets(pageable));
        }

        @GetMapping("/unassigned")
        @Operation(summary = "Get all unassigned assets", description = "Retrieve all assets that are not currently assigned (available in stock)")
        public ResponseEntity<Page<AssetResponse>> getUnassignedAssets(
                        @PageableDefault(size = 20) Pageable pageable) {
                return ResponseEntity.ok(assetService.getUnassignedAssets(pageable));
        }

        // UPDATE OPERATIONS
        @PutMapping("/{id}")
        @Operation(summary = "Update asset", description = "Update an existing asset's details")
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Asset updated successfully"),
                        @ApiResponse(responseCode = "404", description = "Asset not found"),
                        @ApiResponse(responseCode = "400", description = "Invalid update data")
        })
        @PreAuthorize("hasAnyRole('HELPDESK_ADMIN', 'IT_ADMIN', 'ASSET_MANAGER')")
        public ResponseEntity<AssetResponse> updateAsset(
                        @Parameter(description = "Asset UUID", required = true) @PathVariable UUID id,
                        @Valid @RequestBody UpdateAssetRequest request,
                        @RequestHeader(value = "X-User-Id", defaultValue = "system") String userId,
                        @RequestHeader(value = "X-User-Name", defaultValue = "System") String userName) {

                log.info("Updating asset {} by user: {}", id, userName);
                AssetResponse response = assetService.updateAsset(id, request, userId, userName);
                return ResponseEntity.ok(response);
        }

        // ASSIGNMENT OPERATIONS
        @PostMapping("/{id}/assign")
        @Operation(summary = "Assign asset to user", description = """
                        Assign an asset to a user.

                        **Role-Based Access:** Requires HELPDESK_ADMIN, IT_ADMIN, ASSET_MANAGER, or HELPDESK_AGENT role

                        **Actions performed:**
                        - Updates asset status to DEPLOYED
                        - Records assignment in asset history
                        - Creates audit log entry with ASSET_ASSIGNED action
                        """)
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Asset assigned successfully"),
                        @ApiResponse(responseCode = "404", description = "Asset not found"),
                        @ApiResponse(responseCode = "400", description = "Invalid assignment data or asset already assigned")
        })
        @PreAuthorize("hasAnyRole('HELPDESK_ADMIN', 'IT_ADMIN', 'ASSET_MANAGER', 'HELPDESK_AGENT')")
        public ResponseEntity<AssetResponse> assignAsset(
                        @Parameter(description = "Asset UUID", required = true) @PathVariable UUID id,
                        @Valid @RequestBody AssignAssetRequest request,
                        @RequestHeader(value = "X-User-Id", defaultValue = "system") String userId,
                        @RequestHeader(value = "X-User-Name", defaultValue = "System") String userName) {

                log.info("Assigning asset {} to user {} by {}", id, request.getUserId(), userName);
                return ResponseEntity.ok(assetService.assignAsset(id, request, userId, userName));
        }

        @PostMapping("/{id}/unassign")
        @Operation(summary = "Unassign asset from user", description = """
                        Remove asset assignment from current user. This will:
                        - Clear the assigned user information
                        - Update the asset status to IN_STOCK
                        - Record the unassignment in audit history
                        - Publish an ASSET_UNASSIGNED event
                        """)
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Asset unassigned successfully"),
                        @ApiResponse(responseCode = "404", description = "Asset not found")
        })
        @PreAuthorize("hasAnyRole('HELPDESK_ADMIN', 'IT_ADMIN', 'ASSET_MANAGER', 'HELPDESK_AGENT', 'ADMIN', 'SUPER_ADMIN')")
        public ResponseEntity<AssetResponse> unassignAsset(
                        @Parameter(description = "Asset UUID", required = true) @PathVariable UUID id,
                        @RequestHeader(value = "X-User-Id", defaultValue = "system") String userId,
                        @RequestHeader(value = "X-User-Name", defaultValue = "System") String userName) {

                log.info("Unassigning asset {} by {}", id, userName);
                return ResponseEntity.ok(assetService.unassignAsset(id, userId, userName));
        }

        // DELETE OPERATIONS
        @DeleteMapping("/{id}")
        @Operation(summary = "Delete asset", description = """
                        Permanently delete an asset from the inventory.

                        **Warning:** This action cannot be undone. The deletion is recorded in audit logs.

                        Consider using status update to RETIRED instead for audit trail purposes.
                        """)
        @ApiResponses({
                        @ApiResponse(responseCode = "204", description = "Asset deleted successfully"),
                        @ApiResponse(responseCode = "404", description = "Asset not found"),
                        @ApiResponse(responseCode = "403", description = "Insufficient permissions to delete")
        })
        @PreAuthorize("hasAnyRole('IT_ADMIN', 'SUPER_ADMIN', 'ADMIN')")
        public ResponseEntity<Void> deleteAsset(
                        @Parameter(description = "Asset UUID", required = true) @PathVariable UUID id,
                        @RequestHeader(value = "X-User-Id", defaultValue = "system") String userId,
                        @RequestHeader(value = "X-User-Name", defaultValue = "System") String userName) {

                log.warn("Deleting asset {} by {}", id, userName);
                assetService.deleteAsset(id, userId, userName);
                return ResponseEntity.noContent().build();
        }

        // STATISTICS & REPORTS
        @GetMapping("/stats")
        @Operation(summary = "Get asset statistics", description = """
                        Retrieve comprehensive asset inventory statistics for dashboard display.

                        **Includes:**
                        - Total counts by status and type
                        - Department and location distribution
                        - BitLocker protection status
                        - Warranty status summary
                        - Battery health metrics for laptops
                        """)
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Statistics retrieved successfully", content = @Content(schema = @Schema(implementation = AssetStatsResponse.class)))
        })
        public ResponseEntity<AssetStatsResponse> getStats() {
                return ResponseEntity.ok(assetService.getStats());
        }

        @GetMapping("/{id}/history")
        @Operation(summary = "Get asset history", description = """
                        Retrieve complete audit trail for an asset.

                        **Tracked events:** CREATED, UPDATED, ASSIGNED, UNASSIGNED, STATUS_CHANGED, DELETED,
                        BITLOCKER_KEY_STORED, BITLOCKER_KEY_RETRIEVED
                        """)
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "History retrieved successfully"),
                        @ApiResponse(responseCode = "404", description = "Asset not found")
        })
        public ResponseEntity<List<AssetHistory>> getAssetHistory(
                        @Parameter(description = "Asset UUID", required = true) @PathVariable UUID id) {
                return ResponseEntity.ok(assetService.getAssetHistory(id));
        }

        // HEALTH CHECK
        @GetMapping("/health")
        @Operation(summary = "Service health check", description = "Check if the Asset Service is running and responsive")
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Service is healthy")
        })
        public ResponseEntity<String> health() {
                return ResponseEntity.ok("Asset Service is running");
        }

        // HELPER METHODS

}
