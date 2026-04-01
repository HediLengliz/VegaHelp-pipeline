package com.vegaops.asset.integration.superops;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.asset.entity.Asset;
import com.vegaops.asset.entity.StorageDevice;
import com.vegaops.asset.entity.enums.AssetStatus;
import com.vegaops.asset.entity.enums.AssetType;
import com.vegaops.asset.repository.AssetRepository;
import com.vegaops.asset.repository.StorageDeviceRepository;
import com.vegaops.asset.service.AssetCacheService;
import com.vegaops.asset.service.AssetIndexService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class SuperOpsAssetSyncService {

    private final SuperOpsAssetClient client;
    private final AssetRepository assetRepository;
    private final StorageDeviceRepository storageDeviceRepository;
    private final ObjectMapper objectMapper;
    private final AssetCacheService cache;
    private final AssetIndexService assetIndexService;

    @Value("${integration.superops.portal-hw-url:http://localhost:3099}")
    private String portalHwUrl;

    private static final DateTimeFormatter SO_FORMATTER =
            DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS");
    private static final String SUPEROPS_TAG_PREFIX = "SO-";
    private static final String WORKGROUP_DOMAIN = "WORKGROUP";

    /**
     * Auto-sync every 15 minutes.
     */
    @Scheduled(fixedDelay = 15 * 60 * 1000, initialDelay = 60 * 1000)
    public void scheduledSync() {
        if (!client.isEnabled()) return;
        log.info("[SuperOps-Asset-Sync] Scheduled sync starting...");
        syncAll();
    }

    /**
     * Deep full sync every 7 hours — fetches every single asset from SuperOps.
     * Runs alongside the 15-minute incremental sync as a safety net to ensure
     * nothing is missed. Also attempts hardware enrichment for any assets
     * missing CPU/RAM data.
     *
     * 7 hours = 25,200,000 ms. Initial delay: 10 minutes.
     */
    @Scheduled(fixedDelay = 25200000, initialDelay = 600000)
    public void deepFullSync() {
        if (!client.isEnabled()) return;
        log.info("[SuperOps-Asset-Sync] ═══ 7-HOUR DEEP FULL SYNC starting ═══");
        Map<String, Object> result = syncAll();
        log.info("[SuperOps-Asset-Sync] ═══ 7-HOUR DEEP FULL SYNC complete: {} ═══", result);

        // Also try hardware enrichment for any assets missing CPU data
        try {
            syncHardwareEnrichment(50);
        } catch (Exception e) {
            log.warn("[SuperOps-Asset-Sync] Hardware enrichment failed (non-fatal): {}", e.getMessage());
        }
    }

    /**
     * Full sync — fetch all assets from SuperOps and upsert into local DB.
     * Returns a summary map with counts.
     */
    @Transactional
    public Map<String, Object> syncAll() {
        if (!client.isEnabled()) {
            return Map.of("status", "disabled", "message", "SuperOps integration is not enabled");
        }

        List<SuperOpsAssetDto> assets = client.getAllAssets();
        int created = 0, updated = 0, skipped = 0;

        for (SuperOpsAssetDto dto : assets) {
            if (dto.getSuperOpsId() == null) { skipped++; continue; }
            if (dto.getSerialNumber() == null && dto.getName() == null) { skipped++; continue; }

            try {
                Optional<Asset> existing = assetRepository.findBySuperOpsId(dto.getSuperOpsId());
                if (existing.isPresent()) {
                    Asset a = existing.get();
                    updateAsset(a, dto);
                    Asset saved = assetRepository.save(a);
                    if (dto.getDisksJson() != null) syncStorageDevices(saved, dto.getDisksJson());
                    updated++;
                } else {
                    // Also check by serial number to avoid duplicates
                    Optional<Asset> bySerial = dto.getSerialNumber() != null
                            ? assetRepository.findBySerialNumber(dto.getSerialNumber())
                            : Optional.empty();

                    if (bySerial.isPresent()) {
                        Asset a = bySerial.get();
                        a.setSuperOpsId(dto.getSuperOpsId());
                        updateAsset(a, dto);
                        Asset saved = assetRepository.save(a);
                        if (dto.getDisksJson() != null) syncStorageDevices(saved, dto.getDisksJson());
                        assetIndexService.index(saved);
                        updated++;
                    } else {
                        createAsset(dto);
                        created++;
                    }
                }
            } catch (Exception e) {
                log.warn("[SuperOps-Asset-Sync] Failed to upsert asset {}: {}", dto.getSuperOpsId(), e.getMessage());
                skipped++;
            }
        }

        log.info("[SuperOps-Asset-Sync] Done — created:{} updated:{} skipped:{}", created, updated, skipped);
        cache.evict();
        return Map.of(
                "status", "done",
                "totalFetched", assets.size(),
                "created", created,
                "updated", updated,
                "skipped", skipped
        );
    }

    private void createAsset(SuperOpsAssetDto dto) {
        String assetTag = SUPEROPS_TAG_PREFIX + dto.getSuperOpsId().substring(
                Math.max(0, dto.getSuperOpsId().length() - 10));

        // Ensure uniqueness
        if (assetRepository.findByAssetTag(assetTag).isPresent()) {
            assetTag = SUPEROPS_TAG_PREFIX + dto.getSuperOpsId();
        }

        Asset asset = Asset.builder()
                .assetTag(assetTag)
                .superOpsId(dto.getSuperOpsId())
                .build();

        updateAsset(asset, dto);
        Asset saved = assetRepository.save(asset);
        assetIndexService.index(saved);

        // Persist storage devices after asset has an ID
        if (dto.getDisksJson() != null) {
            syncStorageDevices(saved, dto.getDisksJson());
        }
    }

    private void updateAsset(Asset asset, SuperOpsAssetDto dto) {
        // Core fields
        if (dto.getName() != null) asset.setHostname(dto.getName());
        if (dto.getSerialNumber() != null) asset.setSerialNumber(dto.getSerialNumber());
        if (dto.getManufacturer() != null) asset.setManufacturer(dto.getManufacturer());
        if (dto.getModel() != null) asset.setModel(dto.getModel());
        if (dto.getPublicIp() != null) asset.setPublicIp(dto.getPublicIp());
        if (dto.getGateway() != null) asset.setGateway(dto.getGateway());
        if (dto.getDomain() != null) asset.setDomainName(dto.getDomain());
        if (dto.getOsName() != null) asset.setOsName(dto.getOsName());
        if (dto.getPlatformFamily() != null) asset.setPlatformFamily(dto.getPlatformFamily());
        if (dto.getPlatformCategory() != null) asset.setPlatformCategory(dto.getPlatformCategory());

        // SuperOps-specific fields
        asset.setSuperOpsId(dto.getSuperOpsId());
        asset.setSuperOpsClientId(dto.getClientId());
        asset.setSuperOpsClientName(dto.getClientName());
        asset.setSuperOpsSiteId(dto.getSiteId());
        asset.setSuperOpsSiteName(dto.getSiteName());
        asset.setSuperOpsAgentVersion(dto.getAgentVersion());
        asset.setSuperOpsPatchStatus(dto.getPatchStatus());
        asset.setSuperOpsLoggedInUser(dto.getLoggedInUser());
        asset.setSuperOpsRequesterName(dto.getRequesterName());
        asset.setSuperOpsRequesterEmail(dto.getRequesterEmail());
        asset.setSuperOpsUptime(dto.getSysUptime());
        asset.setSuperOpsAssetClass(dto.getAssetClass());
        asset.setSuperOpsDeviceCategory(dto.getDeviceCategory());

        // Map to standard fields
        if (dto.getPrimaryMac() != null) asset.setMacAddress(dto.getPrimaryMac());
        if (dto.getPlatformVersion() != null) asset.setOsVersion(dto.getPlatformVersion());
        if (dto.getLastCommunicatedTime() != null) {
            asset.setSuperOpsLastCommunicatedTime(parseTimestamp(dto.getLastCommunicatedTime()));
            // Use lastCommunicatedTime as the more accurate lastSeenDate
            LocalDateTime communicated = parseTimestamp(dto.getLastCommunicatedTime());
            if (communicated != null) asset.setLastSeenDate(communicated);
        }
        if (dto.getPurchasedDate() != null && asset.getPurchaseDate() == null) {
            asset.setPurchaseDate(parseTimestamp(dto.getPurchasedDate()));
        }
        if (dto.getWarrantyExpiryDate() != null && asset.getWarrantyEndDate() == null) {
            asset.setWarrantyEndDate(parseTimestamp(dto.getWarrantyExpiryDate()));
        }
        // Requester → assigned user (if non-null and not yet assigned)
        if (dto.getRequesterName() != null && asset.getAssignedUserName() == null) {
            asset.setAssignedUserName(dto.getRequesterName());
        }
        if (dto.getRequesterEmail() != null && asset.getAssignedUserEmail() == null) {
            asset.setAssignedUserEmail(dto.getRequesterEmail());
        }

        // Status mapping
        asset.setStatus(mapStatus(dto.getStatus()));

        // AssetType mapping from platformCategory
        AssetType type = mapAssetType(dto.getPlatformCategory());
        if (type != null) asset.setAssetType(type);
        else if (asset.getAssetType() == null) asset.setAssetType(AssetType.OTHER);

        // Timestamps
        if (dto.getLastReportedTime() != null) {
            asset.setLastSeenDate(parseTimestamp(dto.getLastReportedTime()));
        }
        asset.setLastSyncDate(LocalDateTime.now());

        // Domain joined
        if (dto.getDomain() != null && !dto.getDomain().equalsIgnoreCase(WORKGROUP_DOMAIN)) {
            asset.setDomainJoined(true);
        }

        // Hostname fallback (ensure it's never null — required column)
        if (asset.getHostname() == null) asset.setHostname(dto.getSuperOpsId());
        // SerialNumber fallback
        if (asset.getSerialNumber() == null) asset.setSerialNumber(SUPEROPS_TAG_PREFIX + dto.getSuperOpsId());

        // ── Hardware specs (populated when SuperOps API exposes totalRam/processor/disks) ──
        applyHardwareSpecs(asset, dto);
    }

    private void applyHardwareSpecs(Asset asset, SuperOpsAssetDto dto) {
        // RAM: totalRam is in MB; convert to GB
        if (dto.getTotalRamMb() != null && dto.getTotalRamMb() > 0) {
            long ramGb = (long) Math.ceil(dto.getTotalRamMb() / 1024.0);
            asset.setTotalMemoryGB(ramGb);
        }

        // CPU
        if (dto.getProcessorName() != null) asset.setCpuName(dto.getProcessorName());
        if (dto.getProcessorManufacturer() != null) asset.setCpuManufacturer(dto.getProcessorManufacturer());
        if (dto.getProcessorCores() != null && dto.getProcessorCores() > 0) asset.setCpuCores(dto.getProcessorCores());
        if (dto.getProcessorSpeedMhz() != null && dto.getProcessorSpeedMhz() > 0) {
            // SuperOps reports speed in MHz; values < 100 are likely already in GHz
            double ghz = dto.getProcessorSpeedMhz() >= 100
                    ? Math.round(dto.getProcessorSpeedMhz() / 100.0) / 10.0
                    : dto.getProcessorSpeedMhz();
            asset.setCpuSpeedGHz(ghz);
        }
    }

    /**
     * Fallback hardware enrichment — fetches hardware via single-asset getAsset query.
     * Useful when the list query doesn't support hardware fields.
     * Processes up to maxAssets recently-active assets that have no CPU data yet.
     */
    @Transactional
    public Map<String, Object> syncHardwareEnrichment(int maxAssets) {
        if (!client.isEnabled()) return Map.of("status", "disabled");

        List<Asset> candidates = assetRepository.findBySuperOpsIdIsNotNullAndCpuNameIsNull();
        if (candidates.isEmpty()) {
            return Map.of("status", "done", "message", "All assets already have hardware data");
        }

        int enriched = 0, failed = 0;
        List<Asset> batch = candidates.stream().limit(maxAssets).toList();

        for (Asset asset : batch) {
            try {
                SuperOpsAssetDto hw = client.getAssetHardware(asset.getSuperOpsId());
                if (hw != null && (hw.getTotalRamMb() != null || hw.getProcessorName() != null || hw.getDisksJson() != null)) {
                    applyHardwareSpecs(asset, hw);
                    Asset saved = assetRepository.save(asset);
                    if (hw.getDisksJson() != null) syncStorageDevices(saved, hw.getDisksJson());
                    enriched++;
                } else {
                    failed++;
                }
            } catch (Exception e) {
                log.debug("[SuperOps-Asset-Sync] Hardware enrichment failed for {}: {}", asset.getSuperOpsId(), e.getMessage());
                failed++;
            }
        }

        log.info("[SuperOps-Asset-Sync] Hardware enrichment — enriched:{} failed:{} remaining:{}", enriched, failed, candidates.size() - batch.size());
        return Map.of("status", "done", "enriched", enriched, "failed", failed, "remaining", candidates.size() - batch.size());
    }

    /**
     * Syncs CPU, GPU, RAM and physical drive specs from the portal-hardware.js service.
     * Requires portal-hardware.js to be running: cd superops-agent && node portal-hardware.js
     * Not @Transactional at method level — each asset saved in its own transaction to avoid
     * optimistic-lock rollback poisoning the entire batch.
     */
    public Map<String, Object> syncPortalHardware(int maxAssets) {
        List<Asset> candidates = assetRepository.findBySuperOpsIdIsNotNull();
        if (candidates.isEmpty()) return Map.of("status", "done", "message", "No assets with SuperOps ID");

        WebClient hwClient = WebClient.builder().baseUrl(portalHwUrl)
                .codecs(c -> c.defaultCodecs().maxInMemorySize(2 * 1024 * 1024)).build();

        int enriched = 0, failed = 0;
        List<Asset> batch = candidates.stream().limit(maxAssets).toList();

        for (Asset asset : batch) {
            try {
                JsonNode resp = hwClient.get()
                        .uri("/hardware/{id}", asset.getSuperOpsId())
                        .retrieve()
                        .bodyToMono(JsonNode.class)
                        .timeout(Duration.ofSeconds(15))
                        .block();

                if (resp == null || !resp.path("ok").asBoolean(false)) { failed++; continue; }

                // Re-fetch to get latest version — avoids optimistic lock conflict with background scheduler
                Asset fresh = assetRepository.findById(asset.getId()).orElse(null);
                if (fresh == null) { failed++; continue; }

                JsonNode data = resp.path("data");
                applyPortalHardware(fresh, data);
                Asset enrichedAsset = assetRepository.save(fresh);
                assetIndexService.index(enrichedAsset);
                enriched++;
            } catch (Exception e) {
                log.debug("[SuperOps-Portal-HW] Failed for {}: {}", asset.getSuperOpsId(), e.getMessage());
                failed++;
            }
        }

        log.info("[SuperOps-Portal-HW] Done — enriched:{} failed:{} remaining:{}", enriched, failed, candidates.size() - batch.size());
        cache.evict();
        return Map.of("status", "done", "enriched", enriched, "failed", failed, "remaining", candidates.size() - batch.size());
    }

    private void applyPortalHardware(Asset asset, JsonNode data) {
        // ── CPU ──────────────────────────────────────────────────────────────
        // cpu fields: cpuName (String), maxSpeed (JSON scalar: {actualValue, value, unit}),
        // physicalCore, logicalCore (int)
        JsonNode cpu = data.path("cpu");
        if (!cpu.isMissingNode() && !cpu.isNull()) {
            String cpuName = cpu.path("cpuName").asText(null);
            if (cpuName != null && !cpuName.isBlank()) asset.setCpuName(cpuName);

            int physCores = cpu.path("physicalCore").asInt(0);
            if (physCores > 0) asset.setCpuCores(physCores);

            int logicalCores = cpu.path("logicalCore").asInt(0);
            if (logicalCores > 0) asset.setCpuThreads(logicalCores);

            // maxSpeed is a JSON scalar — parse actualValue (GHz)
            JsonNode maxSpeed = cpu.path("maxSpeed");
            if (maxSpeed.isObject()) {
                double ghz = maxSpeed.path("actualValue").asDouble(0);
                if (ghz > 0) asset.setCpuSpeedGHz(Math.round(ghz * 100.0) / 100.0);
            }
        }

        // ── RAM ──────────────────────────────────────────────────────────────
        // totalMemory is a JSON scalar: {actualValue (bytes), value, unit}
        JsonNode mem = data.path("memory");
        if (!mem.isMissingNode() && !mem.isNull()) {
            JsonNode totalMem = mem.path("totalMemory");
            if (totalMem.isObject()) {
                long ramBytes = totalMem.path("actualValue").asLong(0);
                if (ramBytes > 0) {
                    long ramGb = (long) Math.ceil(ramBytes / (1024.0 * 1024 * 1024));
                    asset.setTotalMemoryGB(ramGb);
                }
            }
            int totalSlots = mem.path("totalRamSlots").asInt(0);
            if (totalSlots > 0) asset.setMemorySlots(totalSlots);
        }

        // ── GPU ───────────────────────────────────────────────────────────────
        // gpu is array of videoController; memory is JSON scalar: {actualValue (bytes), value, unit}
        JsonNode gpuArr = data.path("gpu");
        if (gpuArr.isArray() && gpuArr.size() > 0) {
            JsonNode gpu = gpuArr.get(0);
            String gpuName = gpu.path("processor").asText(null);
            if (gpuName != null && !gpuName.isBlank()) asset.setGpuName(gpuName);

            String gpuMfr = gpu.path("compatibility").asText(null);
            if (gpuMfr != null && !gpuMfr.isBlank()) asset.setGpuManufacturer(gpuMfr);

            JsonNode gpuMem = gpu.path("memory");
            if (gpuMem.isObject()) {
                long gpuBytes = gpuMem.path("actualValue").asLong(0);
                if (gpuBytes > 0) {
                    long gpuGb = (long) Math.ceil(gpuBytes / (1024.0 * 1024 * 1024));
                    asset.setGpuMemoryGB(gpuGb);
                }
            }
        }

        // ── Physical drives → storage devices ────────────────────────────────
        // drives: array of hardDriveInfo; driveSize is JSON scalar: {actualValue (bytes), value, unit}
        JsonNode drivesArr = data.path("drives");
        if (drivesArr.isArray() && drivesArr.size() > 0) {
            storageDeviceRepository.deleteByAssetId(asset.getId());
            long totalGb = 0;
            String primaryType = null;
            List<StorageDevice> devices = new ArrayList<>();

            for (JsonNode drive : drivesArr) {
                String name = drive.path("model").asText(null);
                String rawType = drive.path("mediaType").asText(null);
                String type = normalizeStorageType(rawType);

                Long sizeGb = null;
                JsonNode driveSize = drive.path("driveSize");
                if (driveSize.isObject()) {
                    long driveBytes = driveSize.path("actualValue").asLong(0);
                    if (driveBytes > 0) sizeGb = (long) Math.ceil(driveBytes / (1024.0 * 1024 * 1024));
                }
                String serial = drive.path("serialNumber").asText(null);

                if (name != null || sizeGb != null) {
                    devices.add(StorageDevice.builder()
                            .asset(asset)
                            .deviceName(name)
                            .deviceType(type)
                            .capacityGB(sizeGb)
                            .serialNumber(serial)
                            .build());
                    if (sizeGb != null) totalGb += sizeGb;
                    if (primaryType == null && type != null) primaryType = type;
                }
            }

            if (!devices.isEmpty()) {
                storageDeviceRepository.saveAll(devices);
                if (totalGb > 0) asset.setTotalStorageGB(totalGb);
                if (primaryType != null) asset.setPrimaryStorageType(primaryType);
            }
        }
    }

    /**
     * Syncs storage devices for an asset from a JSON array of disk objects.
     * Replaces all existing SuperOps-sourced storage devices for the asset.
     */
    private void syncStorageDevices(Asset asset, String disksJson) {
        try {
            JsonNode disks = objectMapper.readTree(disksJson);
            if (!disks.isArray() || disks.isEmpty()) return;

            // Remove old storage devices for this asset
            storageDeviceRepository.deleteByAssetId(asset.getId());

            long totalGb = 0;
            String primaryType = null;
            List<StorageDevice> devices = new ArrayList<>();

            for (JsonNode disk : disks) {
                String name = firstNonNull(
                        textNode(disk, "model"), textNode(disk, "name"),
                        textNode(disk, "deviceName"), textNode(disk, "diskName"));
                String rawType = firstNonNull(
                        textNode(disk, "diskType"), textNode(disk, "mediaType"),
                        textNode(disk, "type"), textNode(disk, "storageType"));
                String type = normalizeStorageType(rawType);

                // Size may be in MB (most common), or GB if < 1000
                Long sizeMb = firstPositiveLong(disk, "totalDiskSpace", "size", "capacity", "diskSize", "totalSize");
                Long sizeGb = null;
                if (sizeMb != null) {
                    sizeGb = sizeMb > 1000 ? (long) Math.ceil(sizeMb / 1024.0) : sizeMb;
                }

                if (name != null || sizeGb != null) {
                    devices.add(StorageDevice.builder()
                            .asset(asset)
                            .deviceName(name)
                            .deviceType(type)
                            .capacityGB(sizeGb)
                            .build());
                    if (sizeGb != null) totalGb += sizeGb;
                    if (primaryType == null && type != null) primaryType = type;
                }
            }

            if (!devices.isEmpty()) {
                storageDeviceRepository.saveAll(devices);
                if (totalGb > 0) asset.setTotalStorageGB(totalGb);
                if (primaryType != null) asset.setPrimaryStorageType(primaryType);
                assetRepository.save(asset);
            }
        } catch (Exception e) {
            log.debug("[SuperOps-Asset-Sync] Failed to parse disks for asset {}: {}", asset.getId(), e.getMessage());
        }
    }

    private String firstNonNull(String... values) {
        for (String v : values) if (v != null && !v.isBlank()) return v;
        return null;
    }

    private String textNode(JsonNode node, String field) {
        JsonNode n = node.path(field);
        if (n.isNull() || n.isMissingNode()) return null;
        String v = n.asText(null);
        return (v == null || v.isBlank() || "null".equals(v)) ? null : v;
    }

    private Long firstPositiveLong(JsonNode node, String... fields) {
        for (String f : fields) {
            JsonNode n = node.path(f);
            if (!n.isNull() && !n.isMissingNode()) {
                long v = n.asLong(0);
                if (v > 0) return v;
            }
        }
        return null;
    }

    private String normalizeStorageType(String type) {
        if (type == null) return null;
        String upper = type.toUpperCase();
        if (upper.contains("NVME") || upper.contains("NVM")) return "NVMe";
        if (upper.contains("SSD") || upper.contains("SOLID")) return "SSD";
        if (upper.contains("HDD") || upper.contains("HARD") || upper.contains("MECH")) return "HDD";
        return type;
    }

    private AssetStatus mapStatus(String superOpsStatus) {
        if (superOpsStatus == null) return AssetStatus.INACTIVE;
        return switch (superOpsStatus.toUpperCase()) {
            case "ONLINE"  -> AssetStatus.ACTIVE;
            case "OFFLINE" -> AssetStatus.INACTIVE;
            case "IDLE"    -> AssetStatus.ACTIVE;
            default        -> AssetStatus.INACTIVE;
        };
    }

    private AssetType mapAssetType(String platformCategory) {
        if (platformCategory == null) return null;
        return switch (platformCategory.toUpperCase()) {
            case "WORKSTATION"   -> AssetType.WORKSTATION;
            case "LAPTOP"        -> AssetType.LAPTOP;
            case "SERVER"        -> AssetType.SERVER;
            case "DESKTOP"       -> AssetType.DESKTOP;
            case "NETWORK_DEVICE"-> AssetType.NETWORK_DEVICE;
            case "PRINTER"       -> AssetType.PRINTER;
            case "MOBILE"        -> AssetType.MOBILE;
            case "TABLET"        -> AssetType.TABLET;
            default              -> AssetType.OTHER;
        };
    }

    private LocalDateTime parseTimestamp(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            // "2026-03-11T01:52:45.384" — may have variable decimal places
            String normalized = raw.length() > 23 ? raw.substring(0, 23) : raw;
            // Pad milliseconds to 3 digits
            if (normalized.contains(".")) {
                String[] parts = normalized.split("\\.");
                String ms = parts[1];
                while (ms.length() < 3) ms += "0";
                normalized = parts[0] + "." + ms.substring(0, 3);
            } else {
                normalized = normalized + ".000";
            }
            return LocalDateTime.parse(normalized, SO_FORMATTER);
        } catch (DateTimeParseException e) {
            log.debug("[SuperOps-Asset-Sync] Could not parse timestamp: {}", raw);
            return null;
        }
    }
}
