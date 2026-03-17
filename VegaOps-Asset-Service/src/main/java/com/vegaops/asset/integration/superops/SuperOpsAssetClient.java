package com.vegaops.asset.integration.superops;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.*;
import java.util.Collections;

/**
 * SuperOps GraphQL client for asset queries.
 *
 * Confirmed valid fields (discovered via API probing):
 *   assetId, name, hostName, serialNumber, status, manufacturer, model,
 *   publicIp, gateway, platformFamily, agentVersion, domain, platformCategory,
 *   lastReportedTime, platform, loggedInUser, patchStatus,
 *   client (JSON scalar: {accountId, name}),
 *   site   (JSON scalar: {id, name}),
 *   requester (JSON scalar: {name, email})
 *
 * Hardware fields (attempted, auto-disabled if not supported):
 *   totalRam (Integer, MB), processor (JSON), disks (JSON array)
 */
@Component
@Slf4j
@RequiredArgsConstructor
public class SuperOpsAssetClient {

    private static final int PAGE_SIZE = 100;

    private static final String ASSET_FIELDS = """
            assetId
            name
            hostName
            serialNumber
            status
            manufacturer
            model
            publicIp
            gateway
            platformFamily
            agentVersion
            domain
            platformCategory
            lastReportedTime
            platform
            loggedInUser
            patchStatus
            primaryMac
            platformVersion
            sysUptime
            lastCommunicatedTime
            purchasedDate
            warrantyExpiryDate
            assetClass
            deviceCategory
            client
            site
            requester
            """;

    /** Hardware fields — attempted on first sync; auto-disabled if the API rejects them. */
    private static final String HARDWARE_FIELDS = """
            totalRam
            processor
            disks
            """;

    /** Set to false after first failed attempt with hardware fields. Volatile for scheduler thread safety. */
    private volatile boolean hardwareFieldsEnabled = true;

    @Value("${integration.superops.enabled:false}")
    private boolean enabled;

    @Value("${integration.superops.api-url:https://api.superops.ai/msp}")
    private String apiUrl;

    @Value("${integration.superops.api-key:}")
    private String apiKey;

    @Value("${integration.superops.subdomain:}")
    private String subdomain;

    @Value("${integration.superops.timeout:60}")
    private int timeoutSeconds;

    private WebClient webClient;
    private final ObjectMapper objectMapper;

    @PostConstruct
    public void init() {
        if (enabled && apiKey != null && !apiKey.isBlank()) {
            this.webClient = WebClient.builder()
                    .baseUrl(apiUrl)
                    .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                    .defaultHeader("Authorization", "Bearer " + apiKey)
                    .defaultHeader("CustomerSubDomain", subdomain)
                    .build();
            log.info("[SuperOps-Asset] Client initialized — subdomain: {}", subdomain);
        } else {
            log.info("[SuperOps-Asset] Integration disabled or API key not set");
        }
    }

    public boolean isEnabled() {
        return enabled && webClient != null;
    }

    /**
     * Fetches ALL assets from SuperOps using pagination.
     * SuperOps has ~1600 assets; fetches 100 per page.
     */
    public List<SuperOpsAssetDto> getAllAssets() {
        if (!isEnabled()) return List.of();

        List<SuperOpsAssetDto> all = new ArrayList<>();
        int page = 0;
        int totalCount = Integer.MAX_VALUE;

        while (all.size() < totalCount) {
            String body = queryPage(page);
            if (body == null) break;

            try {
                JsonNode root = objectMapper.readTree(body);
                checkForErrors(root, body);

                JsonNode data = root.path("data").path("getAssetList");
                totalCount = data.path("listInfo").path("totalCount").asInt(0);
                JsonNode assets = data.path("assets");

                if (!assets.isArray() || assets.size() == 0) break;

                List<SuperOpsAssetDto> pageResult = parseAssetList(assets);
                all.addAll(pageResult);
                log.info("[SuperOps-Asset] Page {} — fetched {}/{} assets", page, all.size(), totalCount);
                page++;

                if (pageResult.size() < PAGE_SIZE) break; // last page
            } catch (Exception e) {
                log.error("[SuperOps-Asset] Failed parsing page {}: {}", page, e.getMessage());
                break;
            }
        }

        log.info("[SuperOps-Asset] Total assets fetched: {}", all.size());
        return all;
    }

    private String queryPage(int page) {
        String fields = hardwareFieldsEnabled ? ASSET_FIELDS + HARDWARE_FIELDS : ASSET_FIELDS;
        try {
            String response = postGraphQL(buildListQuery(PAGE_SIZE, page, fields), Map.of());
            // On first page with hardware fields, check for GraphQL field-validation errors
            if (hardwareFieldsEnabled) {
                try {
                    JsonNode root = objectMapper.readTree(response);
                    JsonNode errors = root.path("errors");
                    if (errors.isArray() && !errors.isEmpty()) {
                        String msg = errors.get(0).path("message").asText("");
                        if (isFieldValidationError(msg)) {
                            log.warn("[SuperOps-Asset] Hardware fields not supported by API ({}), falling back to basic fields", msg);
                            hardwareFieldsEnabled = false;
                            return postGraphQL(buildListQuery(PAGE_SIZE, page, ASSET_FIELDS), Map.of());
                        }
                    }
                } catch (Exception ignored) {}
            }
            return response;
        } catch (Exception e) {
            if (hardwareFieldsEnabled) {
                log.warn("[SuperOps-Asset] Query with hardware fields failed ({}), retrying without", e.getMessage());
                hardwareFieldsEnabled = false;
                try {
                    return postGraphQL(buildListQuery(PAGE_SIZE, page, ASSET_FIELDS), Map.of());
                } catch (Exception e2) {
                    log.error("[SuperOps-Asset] Query failed for page {}: {}", page, e2.getMessage());
                    return null;
                }
            }
            log.error("[SuperOps-Asset] Query failed for page {}: {}", page, e.getMessage());
            return null;
        }
    }

    private String buildListQuery(int pageSize, int page, String fields) {
        return String.format("""
                { getAssetList(input: { pageSize: %d, page: %d }) {
                    assets { %s }
                    listInfo { totalCount }
                } }
                """, pageSize, page, fields);
    }

    private boolean isFieldValidationError(String msg) {
        if (msg == null) return false;
        String lower = msg.toLowerCase();
        return lower.contains("cannot query") || lower.contains("validation")
                || (lower.contains("field") && (lower.contains("not found") || lower.contains("doesn't exist") || lower.contains("does not exist")));
    }

    /**
     * Fetches hardware details for a single asset using the getAsset query.
     * Returns null if hardware fields are unavailable or the asset doesn't exist.
     */
    public SuperOpsAssetDto getAssetHardware(String assetId) {
        if (!isEnabled()) return null;
        String query = String.format("""
                { getAsset(assetId: "%s") {
                    assetId
                    totalRam
                    processor
                    disks
                } }
                """, assetId);
        try {
            String response = postGraphQL(query, Map.of());
            JsonNode root = objectMapper.readTree(response);
            JsonNode errors = root.path("errors");
            if (errors.isArray() && !errors.isEmpty()) {
                log.debug("[SuperOps-Asset] getAsset hardware error for {}: {}", assetId, errors.get(0).path("message").asText());
                return null;
            }
            JsonNode node = root.path("data").path("getAsset");
            if (node.isNull() || node.isMissingNode()) return null;

            SuperOpsAssetDto dto = new SuperOpsAssetDto();
            dto.setSuperOpsId(text(node, "assetId"));
            parseHardwareFields(node, dto);
            return dto;
        } catch (Exception e) {
            log.debug("[SuperOps-Asset] Failed to fetch hardware for {}: {}", assetId, e.getMessage());
            return null;
        }
    }

    /** Returns raw JSON string from getAsset for debugging hardware field availability. */
    public String debugGetAsset(String assetId) {
        if (!isEnabled()) return "{\"error\":\"disabled\"}";
        String query = String.format("""
                { getAsset(assetId: "%s") {
                    assetId totalRam processor disks
                } }
                """, assetId);
        try {
            return postGraphQL(query, Map.of());
        } catch (Exception e) {
            return "{\"error\":\"" + e.getMessage() + "\"}";
        }
    }

    public boolean isHardwareFieldsEnabled() {
        return hardwareFieldsEnabled;
    }

    /**
     * Fetches complete asset detail from SuperOps for the hardware dashboard.
     * Tries with all hardware/live-metric fields first; falls back to base fields on validation error.
     */
    public Map<String, Object> getFullAssetDetail(String superOpsId) {
        if (!isEnabled()) return Collections.emptyMap();
        try {
            String response = postGraphQL(buildFullDetailQuery(superOpsId, true), Map.of());
            JsonNode root = objectMapper.readTree(response);
            JsonNode errors = root.path("errors");
            if (errors.isArray() && !errors.isEmpty()) {
                // Some extended fields not supported → retry with base only
                response = postGraphQL(buildFullDetailQuery(superOpsId, false), Map.of());
                root = objectMapper.readTree(response);
            }
            JsonNode node = root.path("data").path("getAsset");
            if (node.isNull() || node.isMissingNode()) return Collections.emptyMap();
            return objectMapper.convertValue(node, Map.class);
        } catch (Exception e) {
            log.error("[SuperOps-Asset] getFullAssetDetail failed for {}: {}", superOpsId, e.getMessage());
            return Collections.emptyMap();
        }
    }

    private String buildFullDetailQuery(String assetId, boolean includeHardware) {
        String hwFields = includeHardware ? """
                totalRam usedRam availableRam ramUsagePercentage
                swapTotalRam swapUsedRam swapAvailableRam
                noOfRamSlots usedRamSlots
                processor disks networkAdapters gpu battery
                cpuUsage processCount threadCount
                """ : "";
        return String.format("""
                { getAsset(assetId: "%s") {
                    assetId name hostName serialNumber status manufacturer model
                    publicIp gateway platformFamily agentVersion domain
                    platform platformVersion loggedInUser patchStatus
                    primaryMac lastReportedTime lastCommunicatedTime sysUptime
                    assetClass deviceCategory client site requester
                    %s
                } }
                """, assetId, hwFields);
    }

    private List<SuperOpsAssetDto> parseAssetList(JsonNode assets) {
        List<SuperOpsAssetDto> result = new ArrayList<>();
        for (JsonNode node : assets) {
            SuperOpsAssetDto dto = new SuperOpsAssetDto();
            dto.setSuperOpsId(text(node, "assetId"));
            dto.setName(firstNonNull(text(node, "hostName"), text(node, "name")));
            dto.setSerialNumber(text(node, "serialNumber"));
            dto.setStatus(text(node, "status"));
            dto.setManufacturer(text(node, "manufacturer"));
            dto.setModel(text(node, "model"));
            dto.setPublicIp(text(node, "publicIp"));
            dto.setGateway(text(node, "gateway"));
            dto.setPlatformFamily(text(node, "platformFamily"));
            dto.setAgentVersion(text(node, "agentVersion"));
            dto.setDomain(text(node, "domain"));
            dto.setPlatformCategory(text(node, "platformCategory"));
            dto.setLastReportedTime(text(node, "lastReportedTime"));
            dto.setOsName(text(node, "platform")); // "Microsoft Windows 11 Enterprise"
            dto.setLoggedInUser(text(node, "loggedInUser"));
            dto.setPatchStatus(text(node, "patchStatus"));

            // client is a JSON scalar: {accountId, name}
            JsonNode client = node.path("client");
            if (client.isObject()) {
                dto.setClientId(text(client, "accountId"));
                dto.setClientName(text(client, "name"));
            }

            // site is a JSON scalar: {id, name}
            JsonNode site = node.path("site");
            if (site.isObject()) {
                dto.setSiteId(text(site, "id"));
                dto.setSiteName(text(site, "name"));
            }

            // requester is a JSON scalar: {name, email}
            JsonNode requester = node.path("requester");
            if (requester.isObject()) {
                dto.setRequesterName(text(requester, "name"));
                dto.setRequesterEmail(text(requester, "email"));
            }

            // New fields
            dto.setPrimaryMac(text(node, "primaryMac"));
            dto.setPlatformVersion(text(node, "platformVersion"));
            dto.setSysUptime(text(node, "sysUptime"));
            dto.setLastCommunicatedTime(text(node, "lastCommunicatedTime"));
            dto.setPurchasedDate(text(node, "purchasedDate"));
            dto.setWarrantyExpiryDate(text(node, "warrantyExpiryDate"));

            JsonNode assetClass = node.path("assetClass");
            if (assetClass.isObject()) dto.setAssetClass(text(assetClass, "name"));

            JsonNode deviceCat = node.path("deviceCategory");
            if (deviceCat.isObject()) dto.setDeviceCategory(text(deviceCat, "name"));

            // Hardware fields (present only when hardwareFieldsEnabled succeeded)
            parseHardwareFields(node, dto);

            result.add(dto);
        }
        return result;
    }

    /**
     * Parses hardware fields (totalRam, processor, disks) from a SuperOps asset node.
     * All fields are optional — missing/null values are silently ignored.
     */
    private void parseHardwareFields(JsonNode node, SuperOpsAssetDto dto) {
        // RAM: integer in MB
        JsonNode ramNode = node.path("totalRam");
        if (!ramNode.isNull() && !ramNode.isMissingNode()) {
            int ram = ramNode.asInt(0);
            if (ram > 0) dto.setTotalRamMb(ram);
        }

        // Processor: JSON scalar — try multiple field name variants for sub-fields
        JsonNode proc = node.path("processor");
        if (proc.isObject() && !proc.isEmpty()) {
            dto.setProcessorName(text(proc, "name"));
            dto.setProcessorManufacturer(text(proc, "manufacturer"));

            // Cores: SuperOps uses "numberOfCores" or "numberofCores" or "cores"
            int cores = firstIntValue(proc, "numberOfCores", "numberofCores", "cores", "numCores");
            if (cores > 0) dto.setProcessorCores(cores);

            // Speed: maxClockSpeed in MHz (sometimes GHz — detect by magnitude)
            int speed = firstIntValue(proc, "maxClockSpeed", "clockSpeed", "speed", "processorSpeed");
            if (speed > 0) dto.setProcessorSpeedMhz(speed);
        } else if (proc.isTextual()) {
            // Some versions return processor as a JSON string
            try {
                JsonNode parsed = objectMapper.readTree(proc.asText());
                if (parsed.isObject()) {
                    dto.setProcessorName(text(parsed, "name"));
                    int cores = firstIntValue(parsed, "numberOfCores", "numberofCores", "cores");
                    if (cores > 0) dto.setProcessorCores(cores);
                    int speed = firstIntValue(parsed, "maxClockSpeed", "clockSpeed", "speed");
                    if (speed > 0) dto.setProcessorSpeedMhz(speed);
                }
            } catch (Exception ignored) {}
        }

        // Disks: JSON array
        JsonNode disks = node.path("disks");
        if (disks.isArray() && !disks.isEmpty()) {
            try {
                dto.setDisksJson(objectMapper.writeValueAsString(disks));
            } catch (Exception ignored) {}
        } else if (disks.isTextual() && !disks.asText().isBlank()) {
            // Might come as a JSON string
            try {
                JsonNode parsed = objectMapper.readTree(disks.asText());
                if (parsed.isArray() && !parsed.isEmpty()) {
                    dto.setDisksJson(objectMapper.writeValueAsString(parsed));
                }
            } catch (Exception ignored) {}
        }
    }

    /** Returns the first positive integer found across candidate field names. */
    private int firstIntValue(JsonNode node, String... fields) {
        for (String f : fields) {
            JsonNode n = node.path(f);
            if (!n.isNull() && !n.isMissingNode()) {
                int v = n.asInt(0);
                if (v > 0) return v;
            }
        }
        return 0;
    }

    private String text(JsonNode node, String field) {
        JsonNode n = node.path(field);
        if (n.isNull() || n.isMissingNode()) return null;
        String v = n.asText(null);
        return (v == null || v.isBlank() || "null".equals(v)) ? null : v;
    }

    private String firstNonNull(String... values) {
        for (String v : values) if (v != null && !v.isBlank()) return v;
        return null;
    }

    private String postGraphQL(String query, Map<String, Object> variables) {
        Map<String, Object> body = Map.of("query", query, "variables", variables);
        return webClient.post()
                .bodyValue(body)
                .retrieve()
                .onStatus(status -> status.is4xxClientError() || status.is5xxServerError(),
                        resp -> resp.bodyToMono(String.class)
                                .defaultIfEmpty("<empty>")
                                .flatMap(errBody -> {
                                    log.error("[SuperOps-Asset] HTTP {} error: {}", resp.statusCode(), errBody);
                                    return reactor.core.publisher.Mono.error(
                                            new RuntimeException("SuperOps HTTP " + resp.statusCode()));
                                }))
                .bodyToMono(String.class)
                .timeout(Duration.ofSeconds(timeoutSeconds))
                .block();
    }

    private void checkForErrors(JsonNode root, String rawBody) {
        JsonNode errors = root.path("errors");
        if (errors.isArray() && !errors.isEmpty()) {
            String msg = errors.get(0).path("message").asText("Unknown GraphQL error");
            log.error("[SuperOps-Asset] GraphQL error: {} | Body snippet: {}", msg,
                    rawBody.substring(0, Math.min(200, rawBody.length())));
            throw new RuntimeException("[SuperOps-Asset] GraphQL error: " + msg);
        }
    }
}
