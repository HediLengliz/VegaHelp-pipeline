package com.vegaops.asset.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.asset.dto.request.*;
import com.vegaops.asset.dto.response.*;
import com.vegaops.asset.elasticsearch.AssetDocument;
import com.vegaops.asset.elasticsearch.AssetSearchRepository;
import com.vegaops.asset.entity.*;
import com.vegaops.asset.entity.enums.*;
import com.vegaops.asset.event.AssetEventPublisher;
import com.vegaops.asset.exception.AssetNotFoundException;
import com.vegaops.asset.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class AssetService {

    private final AssetRepository assetRepository;
    private final AssetHistoryRepository historyRepository;
    private final BitlockerKeyRepository bitlockerKeyRepository;
    private final StorageDeviceRepository storageDeviceRepository;
    private final AssetEventPublisher eventPublisher;
    private final ObjectMapper objectMapper;
    private final AssetCacheService cache;
    private final AssetSearchRepository assetSearchRepository;
    private final AssetIndexService assetIndexService;

    private static final AtomicLong assetTagCounter = new AtomicLong(System.currentTimeMillis() % 100000);

    // CREATE
    public AssetResponse createAsset(CreateAssetRequest request, String userId, String userName) {
        log.info("Creating asset: {} by user: {}", request.getHostname(), userName);

        // Generate asset tag if not provided
        String assetTag = request.getAssetTag();
        if (assetTag == null || assetTag.isEmpty()) {
            assetTag = generateAssetTag(request.getAssetType());
        }

        // Check for duplicates
        if (assetRepository.findByAssetTag(assetTag).isPresent()) {
            throw new IllegalArgumentException("Asset tag already exists: " + assetTag);
        }
        if (assetRepository.findBySerialNumber(request.getSerialNumber()).isPresent()) {
            throw new IllegalArgumentException("Serial number already exists: " + request.getSerialNumber());
        }

        Asset asset = Asset.builder()
                .assetTag(assetTag)
                .hostname(request.getHostname())
                .serialNumber(request.getSerialNumber())
                .assetType(request.getAssetType())
                .status(request.getStatus() != null ? request.getStatus() : AssetStatus.IN_STOCK)
                .formFactor(request.getFormFactor())
                .manufacturer(request.getManufacturer())
                .model(request.getModel())
                .modelVersion(request.getModelVersion())
                // CPU
                .cpuName(request.getCpuName())
                .cpuManufacturer(request.getCpuManufacturer())
                .cpuCores(request.getCpuCores())
                .cpuThreads(request.getCpuThreads())
                .cpuSpeedGHz(request.getCpuSpeedGHz())
                // Memory
                .totalMemoryGB(request.getTotalMemoryGB())
                .memoryType(request.getMemoryType())
                // Storage
                .totalStorageGB(request.getTotalStorageGB())
                .primaryStorageType(request.getPrimaryStorageType())
                // GPU
                .gpuName(request.getGpuName())
                .gpuMemoryGB(request.getGpuMemoryGB())
                // Battery
                .hasBattery(request.isHasBattery())
                .batteryHealthPercentage(request.getBatteryHealthPercentage())
                .batteryCycleCount(request.getBatteryCycleCount())
                // OS
                .osName(request.getOsName())
                .osVersion(request.getOsVersion())
                .osBuildNumber(request.getOsBuildNumber())
                .osArchitecture(request.getOsArchitecture())
                // Network
                .ipAddress(request.getIpAddress())
                .macAddress(request.getMacAddress())
                .domainName(request.getDomainName())
                .isDomainJoined(request.isDomainJoined())
                // Assignment
                .assignedUserId(request.getAssignedUserId())
                .assignedUserName(request.getAssignedUserName())
                .assignedUserEmail(request.getAssignedUserEmail())
                .department(request.getDepartment())
                .location(request.getLocation())
                // Management
                .intuneDeviceId(request.getIntuneDeviceId())
                .azureAdDeviceId(request.getAzureAdDeviceId())
                // Purchase
                .purchaseDate(request.getPurchaseDate())
                .purchasePrice(request.getPurchasePrice())
                .purchaseCurrency(request.getPurchaseCurrency())
                .purchaseVendor(request.getPurchaseVendor())
                .warrantyEndDate(request.getWarrantyEndDate())
                // Tags & Custom
                .tags(request.getTags() != null ? request.getTags() : new ArrayList<>())
                .customFields(serializeCustomFields(request.getCustomFields()))
                .notes(request.getNotes())
                // Audit
                .createdBy(userId)
                .build();

        asset = assetRepository.save(asset);
        cache.evict();
        assetIndexService.index(asset);

        // Add storage devices
        if (request.getStorageDevices() != null) {
            for (CreateAssetRequest.StorageDeviceRequest sd : request.getStorageDevices()) {
                StorageDevice device = StorageDevice.builder()
                        .asset(asset)
                        .deviceName(sd.getDeviceName())
                        .deviceType(sd.getDeviceType())
                        .capacityGB(sd.getCapacityGB())
                        .serialNumber(sd.getSerialNumber())
                        .healthPercentage(sd.getHealthPercentage())
                        .build();
                storageDeviceRepository.save(device);
            }
        }

        // Record history
        recordHistory(asset, "CREATED", "asset", null, assetTag, userId, userName, "Asset created");

        // Publish event
        eventPublisher.publishAssetCreated(asset);

        log.info("Asset created: {}", assetTag);
        return mapToResponse(asset);
    }

    // READ
    @Transactional(readOnly = true)
    public AssetResponse getAsset(UUID id) {
        return cache.getById(id.toString()).orElseGet(() -> {
            Asset asset = findById(id);
            AssetResponse resp = mapToResponse(asset);
            cache.putById(id.toString(), resp);
            return resp;
        });
    }

    @Transactional(readOnly = true)
    public AssetResponse getAssetByTag(String assetTag) {
        return cache.getByTag(assetTag).orElseGet(() -> {
            Asset asset = assetRepository.findByAssetTag(assetTag)
                    .orElseThrow(() -> new AssetNotFoundException("Asset not found: " + assetTag));
            AssetResponse resp = mapToResponse(asset);
            cache.putByTag(assetTag, resp);
            return resp;
        });
    }

    @Transactional(readOnly = true)
    public List<AssetResponse> getAssetByHostname(String hostname) {
        List<Asset> assets = assetRepository.findByHostname(hostname);
        return assets.stream().map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public AssetResponse getAssetBySerialNumber(String serialNumber) {
        Asset asset = assetRepository.findBySerialNumber(serialNumber)
                .orElseThrow(() -> new AssetNotFoundException("Asset not found: " + serialNumber));
        return mapToResponse(asset);
    }

    // UPDATE
    public AssetResponse updateAsset(UUID id, UpdateAssetRequest request, String userId, String userName) {
        Asset asset = findById(id);
        log.info("Updating asset: {} by user: {}", asset.getAssetTag(), userName);

        Map<String, String> changes = new HashMap<>();

        if (request.getHostname() != null && !request.getHostname().equals(asset.getHostname())) {
            changes.put("hostname", asset.getHostname() + " -> " + request.getHostname());
            asset.setHostname(request.getHostname());
        }

        if (request.getStatus() != null && request.getStatus() != asset.getStatus()) {
            changes.put("status", asset.getStatus().name() + " -> " + request.getStatus().name());
            asset.setStatus(request.getStatus());
        }

        if (request.getAssetType() != null)
            asset.setAssetType(request.getAssetType());
        if (request.getFormFactor() != null)
            asset.setFormFactor(request.getFormFactor());
        if (request.getManufacturer() != null)
            asset.setManufacturer(request.getManufacturer());
        if (request.getModel() != null)
            asset.setModel(request.getModel());

        // Hardware updates
        if (request.getCpuName() != null)
            asset.setCpuName(request.getCpuName());
        if (request.getCpuCores() != null)
            asset.setCpuCores(request.getCpuCores());
        if (request.getTotalMemoryGB() != null)
            asset.setTotalMemoryGB(request.getTotalMemoryGB());
        if (request.getMemoryType() != null)
            asset.setMemoryType(request.getMemoryType());
        if (request.getTotalStorageGB() != null)
            asset.setTotalStorageGB(request.getTotalStorageGB());
        if (request.getGpuName() != null)
            asset.setGpuName(request.getGpuName());

        // Battery updates
        if (request.getBatteryHealthPercentage() != null) {
            asset.setBatteryHealthPercentage(request.getBatteryHealthPercentage());
            asset.setBatteryStatus(calculateBatteryStatus(request.getBatteryHealthPercentage()));
        }
        if (request.getBatteryCycleCount() != null)
            asset.setBatteryCycleCount(request.getBatteryCycleCount());

        // OS updates
        if (request.getOsName() != null)
            asset.setOsName(request.getOsName());
        if (request.getOsVersion() != null)
            asset.setOsVersion(request.getOsVersion());
        if (request.getOsBuildNumber() != null)
            asset.setOsBuildNumber(request.getOsBuildNumber());

        // Network updates
        if (request.getIpAddress() != null)
            asset.setIpAddress(request.getIpAddress());
        if (request.getMacAddress() != null)
            asset.setMacAddress(request.getMacAddress());

        // BitLocker updates
        if (request.getBitlockerStatus() != null)
            asset.setBitlockerStatus(request.getBitlockerStatus());

        // Location updates
        if (request.getDepartment() != null)
            asset.setDepartment(request.getDepartment());
        if (request.getLocation() != null)
            asset.setLocation(request.getLocation());
        if (request.getBuilding() != null)
            asset.setBuilding(request.getBuilding());
        if (request.getFloor() != null)
            asset.setFloor(request.getFloor());
        if (request.getRoom() != null)
            asset.setRoom(request.getRoom());

        // Tags & Custom
        if (request.getTags() != null)
            asset.setTags(request.getTags());
        if (request.getCustomFields() != null)
            asset.setCustomFields(serializeCustomFields(request.getCustomFields()));
        if (request.getNotes() != null)
            asset.setNotes(request.getNotes());

        asset.setUpdatedBy(userId);
        asset = assetRepository.save(asset);
        cache.evictAsset(asset.getId().toString(), asset.getAssetTag());
        assetIndexService.index(asset);

        if (!changes.isEmpty()) {
            recordHistory(asset, "UPDATED", "multiple", null, changes.toString(), userId, userName, "Asset updated");
        }

        eventPublisher.publishAssetUpdated(asset);

        return mapToResponse(asset);
    }

    // ASSIGN / UNASSIGN
    public AssetResponse assignAsset(UUID id, AssignAssetRequest request, String userId, String userName) {
        Asset asset = findById(id);
        log.info("Assigning asset: {} to user: {}", asset.getAssetTag(), request.getUserName());

        String previousUser = asset.getAssignedUserName();

        asset.setAssignedUserId(request.getUserId());
        asset.setAssignedUserName(request.getUserName());
        asset.setAssignedUserEmail(request.getUserEmail());
        asset.setDepartment(request.getDepartment());
        asset.setLocation(request.getLocation());
        asset.setBuilding(request.getBuilding());
        asset.setFloor(request.getFloor());
        asset.setRoom(request.getRoom());
        asset.setStatus(AssetStatus.DEPLOYED);
        asset.setUpdatedBy(userId);

        asset = assetRepository.save(asset);
        cache.evictAsset(asset.getId().toString(), asset.getAssetTag());
        assetIndexService.index(asset);

        recordHistory(asset, "ASSIGNED", "assignedUser", previousUser, request.getUserName(),
                userId, userName, "Asset assigned to " + request.getUserName());

        eventPublisher.publishAssetAssigned(asset);

        return mapToResponse(asset);
    }

    public AssetResponse unassignAsset(UUID id, String userId, String userName) {
        Asset asset = findById(id);
        log.info("Unassigning asset: {}", asset.getAssetTag());

        String previousUser = asset.getAssignedUserName();

        asset.setAssignedUserId(null);
        asset.setAssignedUserName(null);
        asset.setAssignedUserEmail(null);
        asset.setStatus(AssetStatus.IN_STOCK);
        asset.setUpdatedBy(userId);

        asset = assetRepository.save(asset);
        cache.evictAsset(asset.getId().toString(), asset.getAssetTag());
        assetIndexService.index(asset);

        recordHistory(asset, "UNASSIGNED", "assignedUser", previousUser, null,
                userId, userName, "Asset unassigned from " + previousUser);

        eventPublisher.publishAssetUnassigned(asset, previousUser);

        return mapToResponse(asset);
    }

    // LIST
    @Transactional(readOnly = true)
    public Page<AssetResponse> getAllAssets(Pageable pageable) {
        return assetRepository.findAll(pageable).map(this::mapToResponse);
    }

    /**
     * Returns ALL assets as a flat list — served from Redis cache.
     * On cache miss, loads from DB, stores in Redis (TTL 10 min), returns result.
     */
    @Transactional(readOnly = true)
    public List<AssetResponse> getAllAssetsList() {
        return cache.getList().orElseGet(() -> {
            log.info("[AssetCache] Cache miss — loading {} assets from DB", assetRepository.count());
            List<AssetResponse> list = assetRepository.findAll().stream()
                    .map(this::mapToResponse)
                    .toList();
            cache.putList(list);
            return list;
        });
    }

    @Transactional(readOnly = true)
    public List<AssetResponse> getAssetsBySuperOpsClientId(String superOpsClientId) {
        return assetRepository.findBySuperOpsClientId(superOpsClientId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<AssetResponse> getAssetsByType(AssetType type, Pageable pageable) {
        return assetRepository.findByAssetType(type, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<AssetResponse> getAssetsByStatus(AssetStatus status, Pageable pageable) {
        return assetRepository.findByStatus(status, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<AssetResponse> getAssetsByUser(String userId, Pageable pageable) {
        return assetRepository.findByAssignedUserId(userId, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<AssetResponse> getAssetsByDepartment(String department, Pageable pageable) {
        return assetRepository.findByDepartment(department, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<AssetResponse> getAssignedAssets(Pageable pageable) {
        return assetRepository.findAssignedAssets(pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<AssetResponse> getUnassignedAssets(Pageable pageable) {
        return assetRepository.findUnassignedAssets(pageable).map(this::mapToResponse);
    }

    /**
     * Sanitize user input for Elasticsearch queries.
     * Removes special characters that could break wildcard/query_string queries.
     */
    private String sanitizeSearchQuery(String query) {
        if (query == null) return "";
        // Remove ES reserved characters to prevent query injection
        return query.replaceAll("[+\\-=&|><!(){}\\[\\]^\"~*?:\\\\/]", " ").trim();
    }

    @Transactional(readOnly = true)
    public Page<AssetResponse> searchAssets(String query, Pageable pageable) {
        try {
            String sanitized = sanitizeSearchQuery(query).toLowerCase();
            if (sanitized.isBlank()) return Page.empty(pageable);

            Page<AssetDocument> esPage = assetSearchRepository.searchByQuery(sanitized, pageable);
            List<UUID> ids = esPage.getContent().stream()
                    .map(doc -> UUID.fromString(doc.getId()))
                    .toList();

            if (ids.isEmpty()) {
                return Page.empty(pageable);
            }

            // Bulk-load full entities from DB (preserving ES relevance order)
            Map<UUID, Asset> assetMap = assetRepository.findAllById(ids).stream()
                    .collect(Collectors.toMap(Asset::getId, a -> a));

            List<AssetResponse> ordered = ids.stream()
                    .map(assetMap::get)
                    .filter(Objects::nonNull)
                    .map(this::mapToResponse)
                    .toList();

            return new PageImpl<>(ordered, pageable, esPage.getTotalElements());
        } catch (Exception e) {
            log.warn("[ES] Search failed, falling back to DB: {}", e.getMessage());
            // Fallback to PostgreSQL full-text search
            return assetRepository.searchAssets(query, pageable).map(this::mapToResponse);
        }
    }

    // STATISTICS
    @Transactional(readOnly = true)
    public AssetStatsResponse getStats() {
        return cache.getStats().orElseGet(() -> {
            AssetStatsResponse stats = computeStats();
            cache.putStats(stats);
            return stats;
        });
    }

    @Transactional(readOnly = true)
    AssetStatsResponse computeStats() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime thirtyDaysLater = now.plusDays(30);

        long total = assetRepository.count();
        long active = assetRepository.countByStatus(AssetStatus.ACTIVE);
        long deployed = assetRepository.countByStatus(AssetStatus.DEPLOYED);
        long inStock = assetRepository.countByStatus(AssetStatus.IN_STOCK);
        long maintenance = assetRepository.countByStatus(AssetStatus.MAINTENANCE);
        long retired = assetRepository.countByStatus(AssetStatus.RETIRED);

        long laptops = assetRepository.countByAssetType(AssetType.LAPTOP);
        long desktops = assetRepository.countByAssetType(AssetType.DESKTOP);
        long servers = assetRepository.countByAssetType(AssetType.SERVER);

        long withBitlocker = assetRepository.countWithBitlocker();
        long underWarranty = assetRepository.countUnderWarranty(now);
        long warrantyExpiring = assetRepository.countWarrantyExpiringSoon(now, thirtyDaysLater);

        // Aggregations
        Map<String, Long> byType = assetRepository.countByAssetTypeGrouped().stream()
                .collect(Collectors.toMap(arr -> arr[0].toString(), arr -> (Long) arr[1]));

        Map<String, Long> byStatus = assetRepository.countByStatusGrouped().stream()
                .collect(Collectors.toMap(arr -> arr[0].toString(), arr -> (Long) arr[1]));

        Map<String, Long> byDepartment = assetRepository.countByDepartmentGrouped().stream()
                .collect(Collectors.toMap(arr -> (String) arr[0], arr -> (Long) arr[1]));

        Map<String, Long> byLocation = assetRepository.countByLocationGrouped().stream()
                .collect(Collectors.toMap(arr -> (String) arr[0], arr -> (Long) arr[1]));

        Map<String, Long> byManufacturer = assetRepository.countByManufacturerGrouped().stream()
                .collect(Collectors.toMap(arr -> (String) arr[0], arr -> (Long) arr[1]));

        Double avgBattery = assetRepository.averageBatteryHealth();
        List<Asset> lowBattery = assetRepository.findAssetsWithLowBatteryHealth(50);

        return AssetStatsResponse.builder()
                .totalAssets(total)
                .activeAssets(active)
                .deployedAssets(deployed)
                .inStockAssets(inStock)
                .maintenanceAssets(maintenance)
                .retiredAssets(retired)
                .assetsByType(byType)
                .assetsByStatus(byStatus)
                .assetsByDepartment(byDepartment)
                .assetsByLocation(byLocation)
                .assetsByManufacturer(byManufacturer)
                .assetsWithBitlocker(withBitlocker)
                .assetsWithoutBitlocker(total - withBitlocker)
                .assetsUnderWarranty(underWarranty)
                .assetsWarrantyExpiring30Days(warrantyExpiring)
                .assetsWarrantyExpired(total - underWarranty)
                .laptopsTotal(laptops)
                .desktopsTotal(desktops)
                .serversTotal(servers)
                .averageBatteryHealth(avgBattery != null ? avgBattery : 0)
                .lowBatteryHealthCount(lowBattery.size())
                .build();
    }

    // HISTORY
    @Transactional(readOnly = true)
    public List<AssetHistory> getAssetHistory(UUID assetId) {
        return historyRepository.findByAssetIdOrderByTimestampDesc(assetId);
    }

    // ═══════════════════════════════════════════════════════════════════
    // DELETE
    // ═══════════════════════════════════════════════════════════════════

    public void deleteAsset(UUID id, String userId, String userName) {
        Asset asset = findById(id);
        log.info("Deleting asset: {} by user: {}", asset.getAssetTag(), userName);

        recordHistory(asset, "DELETED", "asset", asset.getAssetTag(), null, userId, userName, "Asset deleted");

        String assetId = asset.getId().toString();
        assetRepository.delete(asset);
        cache.evict();
        assetIndexService.delete(assetId);

        eventPublisher.publishAssetDeleted(asset);
    }

    // HELPER METHODS
    // Find asset by ID or throw exception
    private Asset findById(UUID id) {
        return assetRepository.findById(id)
                .orElseThrow(() -> new AssetNotFoundException("Asset not found: " + id));
    }

    private static final String ASSET_TAG_FORMAT = "%06d";
    private static final String DEFAULT_TAG_PREFIX = "AS";

    private String generateAssetTag(AssetType type) {
        if (type == null) {
            return DEFAULT_TAG_PREFIX + String.format(ASSET_TAG_FORMAT, assetTagCounter.incrementAndGet());
        }
        String prefix = switch (type) {
            case LAPTOP -> "LT";
            case DESKTOP -> "DT";
            case SERVER -> "SV";
            case VIRTUAL_MACHINE -> "VM";
            case WORKSTATION -> "WS";
            case TABLET -> "TB";
            case MOBILE -> "MB";
            case PRINTER -> "PR";
            case NETWORK_DEVICE -> "ND";
            case MONITOR -> "MN";
            case PERIPHERAL -> "PH";
            case OTHER -> DEFAULT_TAG_PREFIX;
        };
        return prefix + String.format(ASSET_TAG_FORMAT, assetTagCounter.incrementAndGet());
    }

    private static final int BATTERY_HEALTH_OK_THRESHOLD = 80;
    private static final int BATTERY_HEALTH_DEGRADED_THRESHOLD = 50;

    private String calculateBatteryStatus(int healthPercentage) {
        if (healthPercentage >= BATTERY_HEALTH_OK_THRESHOLD) return "OK";
        if (healthPercentage >= BATTERY_HEALTH_DEGRADED_THRESHOLD) return "Degraded";
        return "Replace";
    }

    private void recordHistory(Asset asset, String action, String field, String oldValue, String newValue,
            String userId, String userName, String description) {
        AssetHistory history = AssetHistory.builder()
                .assetId(asset.getId())
                .assetTag(asset.getAssetTag())
                .hostname(asset.getHostname())
                .action(action)
                .field(field)
                .oldValue(oldValue)
                .newValue(newValue)
                .description(description)
                .performedById(userId)
                .performedByName(userName)
                .build();

        historyRepository.save(history);
    }

    private String serializeCustomFields(Map<String, Object> customFields) {
        if (customFields == null)
            return null;
        try {
            return objectMapper.writeValueAsString(customFields);
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize custom fields: {}", e.getMessage());
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> deserializeCustomFields(String json) {
        if (json == null || json.isEmpty())
            return new HashMap<>();
        try {
            return objectMapper.readValue(json, Map.class);
        } catch (JsonProcessingException e) {
            log.warn("Failed to deserialize custom fields: {}", e.getMessage());
            return new HashMap<>();
        }
    }

    private AssetResponse mapToResponse(Asset asset) {
        boolean hasBitlockerKey = bitlockerKeyRepository.existsByAssetId(asset.getId());

        // Calculate warranty
        boolean underWarranty = asset.isUnderWarranty();
        long warrantyDays = 0;
        if (asset.getWarrantyEndDate() != null) {
            warrantyDays = ChronoUnit.DAYS.between(LocalDateTime.now(), asset.getWarrantyEndDate());
        }

        // Get storage devices
        List<StorageDevice> storageDevices = storageDeviceRepository.findByAssetId(asset.getId());

        // Build summaries
        String cpuSummary = asset.getCpuName() != null ? String.format("%s (%d cores)", asset.getCpuName(),
                asset.getCpuCores() != null ? asset.getCpuCores() : 0) : null;

        String memorySummary = asset.getTotalMemoryGB() != null ? String.format("%d GB %s", asset.getTotalMemoryGB(),
                asset.getMemoryType() != null ? asset.getMemoryType() : "") : null;

        String storageSummary = asset.getTotalStorageGB() != null ? String.format("%d GB %s", asset.getTotalStorageGB(),
                asset.getPrimaryStorageType() != null ? asset.getPrimaryStorageType() : "") : null;

        return AssetResponse.builder()
                .id(asset.getId())
                .assetTag(asset.getAssetTag())
                .hostname(asset.getHostname())
                .serialNumber(asset.getSerialNumber())
                .assetType(asset.getAssetType())
                .assetTypeDisplayName(asset.getAssetType() != null ? asset.getAssetType().getDisplayName() : null)
                .status(asset.getStatus())
                .statusDisplayName(asset.getStatus() != null ? asset.getStatus().getDisplayName() : null)
                .formFactor(asset.getFormFactor())
                .formFactorDisplayName(asset.getFormFactor() != null ? asset.getFormFactor().getDisplayName() : null)
                .manufacturer(asset.getManufacturer())
                .model(asset.getModel())
                .modelVersion(asset.getModelVersion())
                // Hardware summaries
                .cpuSummary(cpuSummary)
                .memorySummary(memorySummary)
                .storageSummary(storageSummary)
                .gpuSummary(asset.getGpuName() != null
                        ? (asset.getGpuMemoryGB() != null
                            ? asset.getGpuName() + " (" + asset.getGpuMemoryGB() + " GB)"
                            : asset.getGpuName())
                        : null)
                // Hardware details
                .cpuName(asset.getCpuName())
                .cpuManufacturer(asset.getCpuManufacturer())
                .cpuCores(asset.getCpuCores())
                .cpuThreads(asset.getCpuThreads())
                .cpuSpeedGHz(asset.getCpuSpeedGHz())
                .totalMemoryGB(asset.getTotalMemoryGB())
                .memoryType(asset.getMemoryType())
                .totalStorageGB(asset.getTotalStorageGB())
                .primaryStorageType(asset.getPrimaryStorageType())
                .gpuName(asset.getGpuName())
                .gpuManufacturer(asset.getGpuManufacturer())
                .gpuMemoryGB(asset.getGpuMemoryGB())
                // Storage devices
                .storageDevices(storageDevices.stream().map(this::mapStorageDevice).toList())
                // Battery
                .battery(mapBatteryResponse(asset))
                // OS
                .osName(asset.getOsName())
                .osVersion(asset.getOsVersion())
                .osBuildNumber(asset.getOsBuildNumber())
                .osArchitecture(asset.getOsArchitecture())
                .lastBootTime(asset.getLastBootTime())
                // Network
                .ipAddress(asset.getIpAddress())
                .macAddress(asset.getMacAddress())
                .domainName(asset.getDomainName())
                .isDomainJoined(asset.isDomainJoined())
                // BitLocker
                .bitlockerStatus(asset.getBitlockerStatus())
                .hasBitlockerKey(hasBitlockerKey)
                // Assignment
                .assignedUserId(asset.getAssignedUserId())
                .assignedUserName(asset.getAssignedUserName())
                .assignedUserEmail(asset.getAssignedUserEmail())
                .department(asset.getDepartment())
                .location(asset.getLocation())
                .building(asset.getBuilding())
                .floor(asset.getFloor())
                .room(asset.getRoom())
                .isAssigned(asset.isAssigned())
                // Management
                .intuneDeviceId(asset.getIntuneDeviceId())
                .lastSyncDate(asset.getLastSyncDate())
                .lastSeenDate(asset.getLastSeenDate())
                // Purchase
                .purchaseDate(asset.getPurchaseDate())
                .purchasePrice(asset.getPurchasePrice())
                .purchaseCurrency(asset.getPurchaseCurrency())
                .purchaseVendor(asset.getPurchaseVendor())
                .warrantyEndDate(asset.getWarrantyEndDate())
                .isUnderWarranty(underWarranty)
                .warrantyDaysRemaining(Math.max(0, warrantyDays))
                // Tags & Custom
                .tags(asset.getTags())
                .customFields(deserializeCustomFields(asset.getCustomFields()))
                .notes(asset.getNotes())
                // SuperOps RMM
                .superOpsId(asset.getSuperOpsId())
                .superOpsClientId(asset.getSuperOpsClientId())
                .superOpsClientName(asset.getSuperOpsClientName())
                .superOpsSiteId(asset.getSuperOpsSiteId())
                .superOpsSiteName(asset.getSuperOpsSiteName())
                .superOpsAgentVersion(asset.getSuperOpsAgentVersion())
                .superOpsPatchStatus(asset.getSuperOpsPatchStatus())
                .superOpsLoggedInUser(asset.getSuperOpsLoggedInUser())
                .superOpsRequesterName(asset.getSuperOpsRequesterName())
                .superOpsRequesterEmail(asset.getSuperOpsRequesterEmail())
                .superOpsUptime(asset.getSuperOpsUptime())
                .superOpsAssetClass(asset.getSuperOpsAssetClass())
                .superOpsDeviceCategory(asset.getSuperOpsDeviceCategory())
                .superOpsLastCommunicatedTime(asset.getSuperOpsLastCommunicatedTime())
                .gateway(asset.getGateway())
                .platformFamily(asset.getPlatformFamily())
                .platformCategory(asset.getPlatformCategory())
                // Audit
                .createdAt(asset.getCreatedAt())
                .updatedAt(asset.getUpdatedAt())
                .build();
    }

    private AssetResponse.BatteryResponse mapBatteryResponse(Asset asset) {
        if (!asset.isHasBattery())
            return null;

        return AssetResponse.BatteryResponse.builder()
                .hasBattery(true)
                .healthPercentage(asset.getBatteryHealthPercentage() != null ? asset.getBatteryHealthPercentage() : 0)
                .healthStatus(asset.getBatteryStatus())
                .cycleCount(asset.getBatteryCycleCount() != null ? asset.getBatteryCycleCount() : 0)
                .build();
    }

    private AssetResponse.StorageDeviceResponse mapStorageDevice(StorageDevice device) {
        return AssetResponse.StorageDeviceResponse.builder()
                .id(device.getId())
                .deviceName(device.getDeviceName())
                .deviceType(device.getDeviceType())
                .capacityGB(device.getCapacityGB())
                .serialNumber(device.getSerialNumber())
                .healthPercentage(device.getHealthPercentage())
                .build();
    }
}