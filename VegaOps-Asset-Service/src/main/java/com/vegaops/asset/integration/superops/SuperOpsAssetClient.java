package com.vegaops.asset.integration.superops;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.asset.integration.superops.dto.*;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
@Slf4j
public class SuperOpsAssetClient {

    @Value("${integration.superops.enabled:false}")
    private boolean enabled;

    @Value("${integration.superops.api-url:https://api.superops.ai/msp}")
    private String apiUrl;

    @Value("${integration.superops.api-key:}")
    private String apiKey;

    @Value("${integration.superops.subdomain:vegaops}")
    private String subdomain;

    @Value("${integration.superops.timeout:60}")
    private int timeoutSeconds;

    @Value("${integration.superops.scripts.live-metrics:}")
    private String liveMetricsScriptId;

    @Value("${integration.superops.dc-asset-id:}")
    private String dcAssetId;

    private WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    // Simple TTL cache
    private record CachedEntry<T>(T data, Instant expiresAt) {
        boolean isValid() { return Instant.now().isBefore(expiresAt); }
    }
    private final ConcurrentHashMap<String, CachedEntry<?>> cache = new ConcurrentHashMap<>();

    @SuppressWarnings("unchecked")
    private <T> T getCachedOrFetch(String key, int ttlSeconds, java.util.function.Supplier<T> supplier) {
        CachedEntry<?> entry = cache.get(key);
        if (entry != null && entry.isValid()) {
            return (T) entry.data();
        }
        T result = supplier.get();
        if (result != null) {
            cache.put(key, new CachedEntry<>(result, Instant.now().plusSeconds(ttlSeconds)));
        }
        return result;
    }

    @PostConstruct
    public void init() {
        if (enabled && apiKey != null && !apiKey.isEmpty()) {
            this.webClient = WebClient.builder()
                    .baseUrl(apiUrl)
                    .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .defaultHeader("Authorization", "Bearer " + apiKey)
                    .defaultHeader("CustomerSubDomain", subdomain)
                    .build();
            log.info("SuperOps Asset client initialized - Subdomain: {}", subdomain);
        } else {
            log.warn("SuperOps Asset client is disabled or not configured");
        }
    }

    // Fetch asset list from SuperOps
    public SuperOpsAssetListResponse getAssetList(int page, int pageSize) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled, returning empty asset list");
            return SuperOpsAssetListResponse.builder()
                    .assets(new ArrayList<>())
                    .totalCount(0)
                    .build();
        }

        try {
            String query = """
                        query getAssetList($input: ListInfoInput!) {
                            getAssetList(input: $input) {
                                assets {
                                    assetId
                                    name
                                    assetClass { classId name }
                                    client { accountId name }
                                    site { id name }
                                    requester { userId name }
                                    primaryMac
                                    loggedInUser
                                    serialNumber
                                    manufacturer
                                    model
                                    hostName
                                    publicIp
                                    gateway
                                    platform
                                    domain
                                    status
                                    sysUptime
                                    lastCommunicatedTime
                                    agentVersion
                                    platformFamily
                                    platformCategory
                                    platformVersion
                                    patchStatus
                                    warrantyExpiryDate
                                    purchasedDate
                                    lastReportedTime
                                    deviceCategory { id name }
                                }
                                listInfo {
                                    hasMorePages
                                    totalCount
                                    currentPage
                                }
                            }
                        }
                    """;

            Map<String, Object> variables = Map.of(
                    "input", Map.of(
                            "page", page,
                            "pageSize", pageSize));

            Map<String, Object> body = Map.of(
                    "query", query,
                    "variables", variables);

            String responseBody = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            return parseAssetListResponse(responseBody);

        } catch (Exception e) {
            log.error("Failed to fetch asset list from SuperOps: {}", e.getMessage(), e);
            return SuperOpsAssetListResponse.builder()
                    .assets(new ArrayList<>())
                    .totalCount(0)
                    .error(e.getMessage())
                    .build();
        }
    }

    // Run a specific script on an asset via SuperOps GraphQL API
    public String executeScript(String assetId, String scriptId, Map<String, String> arguments) {
        if (!isEnabled())
            return null;

        log.info("Triggering script {} on asset {} with args: {}", scriptId, assetId, arguments);

        try {
            // Prepare arguments as JSON array of {name, value}
            List<Map<String, String>> argList = new ArrayList<>();
            if (arguments != null) {
                arguments.forEach((name, value) -> {
                    argList.add(Map.of("name", name, "value", value));
                });
            }

            String mutation = """
                    mutation runScriptOnAsset($input: RunScriptInput!) {
                        runScriptOnAsset(input: $input) {
                            jobId
                            status
                        }
                    }
                    """;

            Map<String, Object> variables = Map.of(
                    "input", Map.of(
                            "assetId", assetId,
                            "scriptId", scriptId,
                            "arguments", argList));

            Map<String, Object> body = Map.of(
                    "query", mutation,
                    "variables", variables);

            return webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

        } catch (Exception e) {
            log.error("Failed to execute script {} on asset {}: {}", scriptId, assetId, e.getMessage());
            return null;
        }
    }

    // Get single asset by ID from SuperOps
    public SuperOpsAsset getAsset(String assetId) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled");
            return null;
        }

        try {
            String query = """
                        query getAsset($input: AssetIdentifierInput!) {
                            getAsset(input: $input) {
                                assetId
                                name
                                assetClass { classId name }
                                client { accountId name }
                                site { id name }
                                requester { userId name }
                                primaryMac
                                loggedInUser
                                serialNumber
                                manufacturer
                                model
                                hostName
                                publicIp
                                gateway
                                platform
                                domain
                                status
                                sysUptime
                                lastCommunicatedTime
                                agentVersion
                                platformFamily
                                platformCategory
                                platformVersion
                                patchStatus
                                warrantyExpiryDate
                                purchasedDate
                                customFields
                                lastReportedTime
                                deviceCategory { id name }
                            }
                        }
                    """;

            Map<String, Object> variables = Map.of(
                    "input", Map.of("assetId", assetId));

            Map<String, Object> body = Map.of(
                    "query", query,
                    "variables", variables);

            String responseBody = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode assetNode = root.path("data").path("getAsset");

            if (assetNode.isMissingNode() || assetNode.isNull()) {
                return null;
            }

            return parseAsset(assetNode);

        } catch (Exception e) {
            log.error("Failed to fetch asset {} from SuperOps: {}", assetId, e.getMessage(), e);
            return null;
        }
    }

    // Search for an asset by its logged-in user (AD Account)
    public SuperOpsAsset findAssetByLoggedInUser(String username) {
        if (!isEnabled())
            return null;

        log.info("Searching for asset assigned to user: {}", username);
        // Default search top 100 assets
        int page = 1;
        int pageSize = 100;

        SuperOpsAssetListResponse response = getAssetList(page, pageSize);
        if (response.getAssets() == null)
            return null;

        for (SuperOpsAsset asset : response.getAssets()) {
            if (username.equalsIgnoreCase(asset.getLoggedInUser()) ||
                    username.equalsIgnoreCase(asset.getName()) ||
                    (asset.getHostName() != null && username.equalsIgnoreCase(asset.getHostName()))) {
                return asset;
            }
        }
        return null;
    }

    // Fetch service catalog items from SuperOps
    public List<SuperOpsServiceCatalogItem> getServiceCatalogItemList(int page, int pageSize) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled, returning empty service catalog");
            return new ArrayList<>();
        }

        try {
            String query = """
                        query getServiceCatalogItemList($input: ListInfoInput!) {
                            getServiceCatalogItemList(input: $input) {
                                items {
                                    itemId
                                    name
                                    description
                                    type
                                    status
                                    category { categoryId name }
                                    price
                                    quantity
                                }
                                listInfo {
                                    hasMorePages
                                    totalCount
                                }
                            }
                        }
                    """;

            Map<String, Object> variables = Map.of(
                    "input", Map.of(
                            "page", page,
                            "pageSize", pageSize));

            Map<String, Object> body = Map.of(
                    "query", query,
                    "variables", variables);

            String responseBody = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            return parseServiceCatalogResponse(responseBody);

        } catch (Exception e) {
            log.error("Failed to fetch service catalog from SuperOps: {}", e.getMessage(), e);
            return new ArrayList<>();
        }
    }

    // Fetch service categories from SuperOps
    public List<Map<String, String>> getServiceCategoryList() {
        if (!isEnabled()) {
            return new ArrayList<>();
        }

        try {
            String query = """
                        query getServiceCategoryList {
                            getServiceCategoryList {
                                categoryId
                                name
                            }
                        }
                    """;

            Map<String, Object> body = Map.of("query", query);

            String responseBody = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode categories = root.path("data").path("getServiceCategoryList");

            List<Map<String, String>> result = new ArrayList<>();
            if (categories.isArray()) {
                for (JsonNode cat : categories) {
                    result.add(Map.of(
                            "categoryId", cat.path("categoryId").asText(),
                            "name", cat.path("name").asText()));
                }
            }
            return result;

        } catch (Exception e) {
            log.error("Failed to fetch service categories from SuperOps: {}", e.getMessage(), e);
            return new ArrayList<>();
        }
    }

    // Fetch hardware summary (CPU, Memory, Disk volumes, Network interfaces) for a single asset.
    public SuperOpsAssetSummary getAssetSummary(String assetId) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled");
            return null;
        }

        try {
            String query = """
                        query getAssetSummary($input: AssetIdentifierInput!) {
                            getAssetSummary(input: $input) {
                                cpu {
                                    name
                                    manufacturer
                                    cores
                                    logicalProcessors
                                    speed
                                    architecture
                                    socketDesignation
                                    status
                                    l2CacheSize
                                    l3CacheSize
                                }
                                memory {
                                    totalMemory
                                    usedMemory
                                    freeMemory
                                    memoryUsagePercent
                                    slots {
                                        slotName
                                        capacity
                                        speed
                                        type
                                        manufacturer
                                        serialNumber
                                        formFactor
                                    }
                                }
                                disk {
                                    name
                                    size
                                    freeSize
                                    usedPercent
                                    fileSystem
                                    mountPoint
                                    driveType
                                }
                                assetInterface {
                                    name
                                    macAddress
                                    ipAddress
                                    subnetMask
                                    defaultGateway
                                    dnsServers
                                    speed
                                    status
                                    adapterType
                                    dhcpEnabled
                                }
                                lastUserLog {
                                    id
                                    name
                                    lastLoginTime
                                }
                            }
                        }
                    """;

            Map<String, Object> variables = Map.of(
                    "input", Map.of("assetId", assetId));

            Map<String, Object> body = Map.of(
                    "query", query,
                    "variables", variables);

            String responseBody = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            return parseAssetSummary(responseBody);

        } catch (Exception e) {
            log.error("Failed to fetch asset summary for {} from SuperOps: {}", assetId, e.getMessage(), e);
            return null;
        }
    }

    // Fetch detailed disk/volume information for a single asset.
    public List<SuperOpsAssetDiskDetail> getAssetDiskDetails(String assetId) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled");
            return new ArrayList<>();
        }

        try {
            String query = """
                        query getAssetDiskDetails($input: AssetIdentifierInput!) {
                            getAssetDiskDetails(input: $input) {
                                drive
                                discType
                                fileSystem
                                maxFileLength
                                autoMounted
                                compressed
                                pageFile
                                indexed
                                size
                                freeSize
                                activeTime
                                responseTime
                                readSpeed
                                writeSpeed
                                driveUsage
                            }
                        }
                    """;

            Map<String, Object> variables = Map.of(
                    "input", Map.of("assetId", assetId));

            Map<String, Object> body = Map.of(
                    "query", query,
                    "variables", variables);

            String responseBody = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            return parseDiskDetails(responseBody);

        } catch (Exception e) {
            log.error("Failed to fetch disk details for {} from SuperOps: {}", assetId, e.getMessage(), e);
            return new ArrayList<>();
        }
    }

    // Fetch installed software list for a single asset (paginated).
    public SuperOpsSoftwareListResponse getAssetSoftwareList(String assetId, int page, int pageSize) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled");
            return SuperOpsSoftwareListResponse.builder()
                    .software(new ArrayList<>())
                    .totalCount(0)
                    .build();
        }

        try {
            String query = """
                        query getAssetSoftwareList($input: AssetDetailsListInput!) {
                            getAssetSoftwareList(input: $input) {
                                software {
                                    name
                                    version
                                    publisher
                                    installDate
                                    size
                                    architecture
                                    installLocation
                                }
                                listInfo {
                                    hasMorePages
                                    totalCount
                                    currentPage
                                }
                            }
                        }
                    """;

            Map<String, Object> variables = Map.of(
                    "input", Map.of(
                            "assetId", assetId,
                            "page", page,
                            "pageSize", pageSize));

            Map<String, Object> body = Map.of(
                    "query", query,
                    "variables", variables);

            String responseBody = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            return parseSoftwareListResponse(responseBody);

        } catch (Exception e) {
            log.error("Failed to fetch software list for {} from SuperOps: {}", assetId, e.getMessage(), e);
            return SuperOpsSoftwareListResponse.builder()
                    .software(new ArrayList<>())
                    .totalCount(0)
                    .error(e.getMessage())
                    .build();
        }
    }

    // Fetch full asset detail: basic info + hardware summary + disk details + software. Combines multiple API calls into on...
    public SuperOpsAssetFullDetail getAssetFullDetail(String assetId) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled");
            return null;
        }

        log.info("Fetching full asset detail for asset: {}", assetId);

        // Fetch basic asset info
        SuperOpsAsset asset = getAsset(assetId);
        if (asset == null) {
            log.warn("Asset {} not found in SuperOps", assetId);
            return null;
        }

        // Fetch hardware summary, disk details, and software in parallel-ish fashion
        SuperOpsAssetSummary summary = getAssetSummary(assetId);
        List<SuperOpsAssetDiskDetail> diskDetails = getAssetDiskDetails(assetId);

        // Fetch first page of software (100 items max)
        SuperOpsSoftwareListResponse softwareResponse = getAssetSoftwareList(assetId, 1, 100);
        List<SuperOpsAssetSoftware> software = softwareResponse.getSoftware() != null
                ? softwareResponse.getSoftware()
                : new ArrayList<>();
        int totalSoftwareCount = softwareResponse.getTotalCount();

        return SuperOpsAssetFullDetail.from(asset, summary, diskDetails, software, totalSoftwareCount);
    }

    // ==================== CACHED ACCESSORS ====================

    public SuperOpsAssetSummary getCachedAssetSummary(String assetId) {
        return getCachedOrFetch("summary:" + assetId, 15, () -> getAssetSummary(assetId));
    }

    public List<SuperOpsAssetDiskDetail> getCachedAssetDiskDetails(String assetId) {
        return getCachedOrFetch("disks:" + assetId, 15, () -> getAssetDiskDetails(assetId));
    }

    public SuperOpsAsset getCachedAsset(String assetId) {
        return getCachedOrFetch("asset:" + assetId, 30, () -> getAsset(assetId));
    }

    // ==================== LIVE METRICS ====================

    public AssetLiveMetrics getAssetLiveMetrics(String assetId) {
        if (!isEnabled() || liveMetricsScriptId == null || liveMetricsScriptId.isEmpty()) {
            log.warn("Live metrics not available: SuperOps disabled or script ID not configured");
            return null;
        }

        return getCachedOrFetch("liveMetrics:" + assetId, 60, () -> {
            try {
                log.info("Executing live metrics script on asset {}", assetId);
                String response = executeScript(assetId, liveMetricsScriptId,
                        Map.of("ComputerName", "localhost"));

                if (response == null) {
                    return null;
                }

                JsonNode root = objectMapper.readTree(response);
                JsonNode data = root.path("data").path("runScriptOnAsset");
                if (!data.isMissingNode()) {
                    log.info("Live metrics script triggered, job: {}", data.path("jobId").asText());
                }

                // Script execution is async - return null for first call
                // Subsequent calls will get cached result once polling completes
                return AssetLiveMetrics.builder()
                        .status("PENDING")
                        .hostname(assetId)
                        .timestamp(Instant.now().toString())
                        .build();
            } catch (Exception e) {
                log.error("Failed to get live metrics for asset {}: {}", assetId, e.getMessage());
                return AssetLiveMetrics.builder()
                        .status("FAILED")
                        .error(e.getMessage())
                        .timestamp(Instant.now().toString())
                        .build();
            }
        });
    }

    // ==================== DASHBOARD COMPOSITE ====================

    public AssetDashboardResponse getAssetDashboard(String assetId) {
        if (!isEnabled()) {
            return null;
        }

        log.debug("Fetching dashboard data for asset: {}", assetId);

        SuperOpsAsset asset = getCachedAsset(assetId);
        if (asset == null) {
            return null;
        }

        SuperOpsAssetSummary summary = getCachedAssetSummary(assetId);
        List<SuperOpsAssetDiskDetail> diskDetails = getCachedAssetDiskDetails(assetId);
        AssetLiveMetrics liveMetrics = getAssetLiveMetrics(assetId);

        return AssetDashboardResponse.builder()
                .asset(asset)
                .summary(summary)
                .diskDetails(diskDetails)
                .liveMetrics(liveMetrics)
                .lastUpdated(Instant.now().toString())
                .build();
    }

    // ==================== PARSING METHODS ====================

    private SuperOpsAssetListResponse parseAssetListResponse(String response) {
        try {
            JsonNode root = objectMapper.readTree(response);

            // Check for errors
            JsonNode errors = root.path("errors");
            if (errors.isArray() && errors.size() > 0) {
                String errorMessage = errors.get(0).path("message").asText("Unknown error");
                return SuperOpsAssetListResponse.builder()
                        .assets(new ArrayList<>())
                        .totalCount(0)
                        .error(errorMessage)
                        .build();
            }

            JsonNode data = root.path("data").path("getAssetList");
            JsonNode assetsNode = data.path("assets");
            JsonNode listInfo = data.path("listInfo");

            List<SuperOpsAsset> assets = new ArrayList<>();
            if (assetsNode.isArray()) {
                for (JsonNode assetNode : assetsNode) {
                    assets.add(parseAsset(assetNode));
                }
            }

            return SuperOpsAssetListResponse.builder()
                    .assets(assets)
                    .totalCount(listInfo.path("totalCount").asInt(0))
                    .hasMorePages(listInfo.path("hasMorePages").asBoolean(false))
                    .currentPage(listInfo.path("currentPage").asInt(1))
                    .build();

        } catch (Exception e) {
            log.error("Failed to parse asset list response: {}", e.getMessage(), e);
            return SuperOpsAssetListResponse.builder()
                    .assets(new ArrayList<>())
                    .totalCount(0)
                    .error(e.getMessage())
                    .build();
        }
    }

    private SuperOpsAsset parseAsset(JsonNode node) {
        return SuperOpsAsset.builder()
                .assetId(node.path("assetId").asText())
                .name(node.path("name").asText())
                .assetClassName(node.path("assetClass").path("name").asText())
                .clientName(node.path("client").path("name").asText())
                .clientId(node.path("client").path("accountId").asText())
                .siteName(node.path("site").path("name").asText())
                .siteId(node.path("site").path("id").asText())
                .primaryMac(node.path("primaryMac").asText())
                .loggedInUser(node.path("loggedInUser").asText())
                .serialNumber(node.path("serialNumber").asText())
                .manufacturer(node.path("manufacturer").asText())
                .model(node.path("model").asText())
                .hostName(node.path("hostName").asText())
                .publicIp(node.path("publicIp").asText())
                .gateway(node.path("gateway").asText())
                .platform(node.path("platform").asText())
                .domain(node.path("domain").asText())
                .status(node.path("status").asText())
                .sysUptime(node.path("sysUptime").asText())
                .lastCommunicatedTime(node.path("lastCommunicatedTime").asText())
                .agentVersion(node.path("agentVersion").asText())
                .platformFamily(node.path("platformFamily").asText())
                .platformCategory(node.path("platformCategory").asText())
                .platformVersion(node.path("platformVersion").asText())
                .patchStatus(node.path("patchStatus").asText())
                .warrantyExpiryDate(node.path("warrantyExpiryDate").asText())
                .purchasedDate(node.path("purchasedDate").asText())
                .lastReportedTime(node.path("lastReportedTime").asText())
                .deviceCategoryName(node.path("deviceCategory").path("name").asText())
                .deviceCategoryId(node.path("deviceCategory").path("id").asText())
                .customFields(parseCustomFields(node.path("customFields")))
                .build();
    }

    private List<SuperOpsServiceCatalogItem> parseServiceCatalogResponse(String response) {
        try {
            JsonNode root = objectMapper.readTree(response);
            JsonNode items = root.path("data").path("getServiceCatalogItemList").path("items");

            List<SuperOpsServiceCatalogItem> result = new ArrayList<>();
            if (items.isArray()) {
                for (JsonNode item : items) {
                    result.add(SuperOpsServiceCatalogItem.builder()
                            .itemId(item.path("itemId").asText())
                            .name(item.path("name").asText())
                            .description(item.path("description").asText())
                            .type(item.path("type").asText())
                            .status(item.path("status").asText())
                            .categoryId(item.path("category").path("categoryId").asText())
                            .categoryName(item.path("category").path("name").asText())
                            .price(item.path("price").asText())
                            .quantity(item.path("quantity").asText())
                            .build());
                }
            }
            return result;

        } catch (Exception e) {
            log.error("Failed to parse service catalog response: {}", e.getMessage(), e);
            return new ArrayList<>();
        }
    }

    private SuperOpsAssetSummary parseAssetSummary(String response) {
        try {
            JsonNode root = objectMapper.readTree(response);
            JsonNode data = root.path("data").path("getAssetSummary");

            if (data.isMissingNode() || data.isNull()) {
                return null;
            }

            SuperOpsAssetSummary.SuperOpsAssetSummaryBuilder builder = SuperOpsAssetSummary.builder();

            // CPU
            JsonNode cpuNode = data.path("cpu");
            if (!cpuNode.isMissingNode() && !cpuNode.isNull()) {
                builder.cpu(SuperOpsAssetSummary.CpuInfo.builder()
                        .name(textOrNull(cpuNode, "name"))
                        .manufacturer(textOrNull(cpuNode, "manufacturer"))
                        .cores(intOrNull(cpuNode, "cores"))
                        .logicalProcessors(intOrNull(cpuNode, "logicalProcessors"))
                        .speed(textOrNull(cpuNode, "speed"))
                        .architecture(textOrNull(cpuNode, "architecture"))
                        .socketDesignation(textOrNull(cpuNode, "socketDesignation"))
                        .status(textOrNull(cpuNode, "status"))
                        .l2CacheSize(textOrNull(cpuNode, "l2CacheSize"))
                        .l3CacheSize(textOrNull(cpuNode, "l3CacheSize"))
                        .build());
            }

            // Memory
            JsonNode memNode = data.path("memory");
            if (!memNode.isMissingNode() && !memNode.isNull()) {
                List<SuperOpsAssetSummary.MemorySlot> slots = new ArrayList<>();
                JsonNode slotsNode = memNode.path("slots");
                if (slotsNode.isArray()) {
                    for (JsonNode slot : slotsNode) {
                        slots.add(SuperOpsAssetSummary.MemorySlot.builder()
                                .slotName(textOrNull(slot, "slotName"))
                                .capacity(textOrNull(slot, "capacity"))
                                .speed(textOrNull(slot, "speed"))
                                .type(textOrNull(slot, "type"))
                                .manufacturer(textOrNull(slot, "manufacturer"))
                                .serialNumber(textOrNull(slot, "serialNumber"))
                                .formFactor(textOrNull(slot, "formFactor"))
                                .build());
                    }
                }

                builder.memory(SuperOpsAssetSummary.MemoryInfo.builder()
                        .totalMemory(textOrNull(memNode, "totalMemory"))
                        .usedMemory(textOrNull(memNode, "usedMemory"))
                        .freeMemory(textOrNull(memNode, "freeMemory"))
                        .memoryUsagePercent(textOrNull(memNode, "memoryUsagePercent"))
                        .slots(slots)
                        .build());
            }

            // Disk volumes
            JsonNode diskNode = data.path("disk");
            if (diskNode.isArray()) {
                List<SuperOpsAssetSummary.DiskInfo> disks = new ArrayList<>();
                for (JsonNode d : diskNode) {
                    disks.add(SuperOpsAssetSummary.DiskInfo.builder()
                            .name(textOrNull(d, "name"))
                            .size(textOrNull(d, "size"))
                            .freeSize(textOrNull(d, "freeSize"))
                            .usedPercent(textOrNull(d, "usedPercent"))
                            .fileSystem(textOrNull(d, "fileSystem"))
                            .mountPoint(textOrNull(d, "mountPoint"))
                            .driveType(textOrNull(d, "driveType"))
                            .build());
                }
                builder.disks(disks);
            }

            // Network interfaces
            JsonNode netNode = data.path("assetInterface");
            if (netNode.isArray()) {
                List<SuperOpsAssetSummary.NetworkInterface> interfaces = new ArrayList<>();
                for (JsonNode n : netNode) {
                    interfaces.add(SuperOpsAssetSummary.NetworkInterface.builder()
                            .name(textOrNull(n, "name"))
                            .macAddress(textOrNull(n, "macAddress"))
                            .ipAddress(textOrNull(n, "ipAddress"))
                            .subnetMask(textOrNull(n, "subnetMask"))
                            .defaultGateway(textOrNull(n, "defaultGateway"))
                            .dnsServers(textOrNull(n, "dnsServers"))
                            .speed(textOrNull(n, "speed"))
                            .status(textOrNull(n, "status"))
                            .adapterType(textOrNull(n, "adapterType"))
                            .dhcpEnabled(boolOrNull(n, "dhcpEnabled"))
                            .build());
                }
                builder.networkInterfaces(interfaces);
            }

            // Last user log
            JsonNode userLogNode = data.path("lastUserLog");
            if (!userLogNode.isMissingNode() && !userLogNode.isNull()) {
                builder.lastUserLog(SuperOpsAssetSummary.UserLogInfo.builder()
                        .id(textOrNull(userLogNode, "id"))
                        .name(textOrNull(userLogNode, "name"))
                        .lastLoginTime(textOrNull(userLogNode, "lastLoginTime"))
                        .build());
            }

            return builder.build();

        } catch (Exception e) {
            log.error("Failed to parse asset summary response: {}", e.getMessage(), e);
            return null;
        }
    }

    private List<SuperOpsAssetDiskDetail> parseDiskDetails(String response) {
        try {
            JsonNode root = objectMapper.readTree(response);
            JsonNode data = root.path("data").path("getAssetDiskDetails");

            List<SuperOpsAssetDiskDetail> details = new ArrayList<>();
            if (data.isArray()) {
                for (JsonNode d : data) {
                    details.add(SuperOpsAssetDiskDetail.builder()
                            .drive(textOrNull(d, "drive"))
                            .discType(textOrNull(d, "discType"))
                            .fileSystem(textOrNull(d, "fileSystem"))
                            .maxFileLength(textOrNull(d, "maxFileLength"))
                            .autoMounted(boolOrNull(d, "autoMounted"))
                            .compressed(boolOrNull(d, "compressed"))
                            .pageFile(boolOrNull(d, "pageFile"))
                            .indexed(boolOrNull(d, "indexed"))
                            .size(textOrNull(d, "size"))
                            .freeSize(textOrNull(d, "freeSize"))
                            .activeTime(textOrNull(d, "activeTime"))
                            .responseTime(textOrNull(d, "responseTime"))
                            .readSpeed(textOrNull(d, "readSpeed"))
                            .writeSpeed(textOrNull(d, "writeSpeed"))
                            .driveUsage(textOrNull(d, "driveUsage"))
                            .build());
                }
            }
            return details;

        } catch (Exception e) {
            log.error("Failed to parse disk details response: {}", e.getMessage(), e);
            return new ArrayList<>();
        }
    }

    private SuperOpsSoftwareListResponse parseSoftwareListResponse(String response) {
        try {
            JsonNode root = objectMapper.readTree(response);

            JsonNode errors = root.path("errors");
            if (errors.isArray() && errors.size() > 0) {
                String errorMessage = errors.get(0).path("message").asText("Unknown error");
                return SuperOpsSoftwareListResponse.builder()
                        .software(new ArrayList<>())
                        .totalCount(0)
                        .error(errorMessage)
                        .build();
            }

            JsonNode data = root.path("data").path("getAssetSoftwareList");
            JsonNode softwareNode = data.path("software");
            JsonNode listInfo = data.path("listInfo");

            List<SuperOpsAssetSoftware> softwareList = new ArrayList<>();
            if (softwareNode.isArray()) {
                for (JsonNode s : softwareNode) {
                    softwareList.add(SuperOpsAssetSoftware.builder()
                            .name(textOrNull(s, "name"))
                            .version(textOrNull(s, "version"))
                            .publisher(textOrNull(s, "publisher"))
                            .installDate(textOrNull(s, "installDate"))
                            .size(textOrNull(s, "size"))
                            .architecture(textOrNull(s, "architecture"))
                            .installLocation(textOrNull(s, "installLocation"))
                            .build());
                }
            }

            return SuperOpsSoftwareListResponse.builder()
                    .software(softwareList)
                    .totalCount(listInfo.path("totalCount").asInt(0))
                    .hasMorePages(listInfo.path("hasMorePages").asBoolean(false))
                    .currentPage(listInfo.path("currentPage").asInt(1))
                    .build();

        } catch (Exception e) {
            log.error("Failed to parse software list response: {}", e.getMessage(), e);
            return SuperOpsSoftwareListResponse.builder()
                    .software(new ArrayList<>())
                    .totalCount(0)
                    .error(e.getMessage())
                    .build();
        }
    }

    // ==================== UTILITY METHODS ====================

    private String textOrNull(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (value.isMissingNode() || value.isNull()) {
            return null;
        }
        String text = value.asText();
        return text.isEmpty() ? null : text;
    }

    private Integer intOrNull(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (value.isMissingNode() || value.isNull()) {
            return null;
        }
        return value.asInt();
    }

    private Object parseCustomFields(JsonNode node) {
        if (node.isMissingNode() || node.isNull()) {
            return null;
        }
        try {
            return objectMapper.treeToValue(node, Object.class);
        } catch (Exception e) {
            return node.asText();
        }
    }

    private Boolean boolOrNull(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (value.isMissingNode() || value.isNull()) {
            return null;
        }
        return value.asBoolean();
    }

    public boolean isEnabled() {
        return enabled && webClient != null;
    }
}
