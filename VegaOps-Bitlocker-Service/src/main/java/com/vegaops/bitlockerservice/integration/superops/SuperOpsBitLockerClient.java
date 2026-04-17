package com.vegaops.bitlockerservice.integration.superops;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.*;

/**
 * SuperOps MSP API client for asset lookup and BitLocker status.
 *
 * Uses the public MSP API at {@code POST https://api.superops.ai/msp}:
 * <ul>
 *   <li>{@code getAssetList} — resolve computer name to SuperOps asset ID</li>
 *   <li>{@code getAssetSummary} — get disk info including BitLocker status</li>
 * </ul>
 *
 * Note: the internal portal query {@code getAssetBitlockerInfo} (discovered in
 * rmm.bundle.js) is NOT available on the public MSP API — it requires portal
 * session auth. This client uses the publicly available queries instead.
 */
@Component
@Slf4j
public class SuperOpsBitLockerClient {

    private final SuperOpsConfig config;
    private final WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public SuperOpsBitLockerClient(SuperOpsConfig config, WebClient.Builder webClientBuilder) {
        this.config = config;
        this.webClient = webClientBuilder
                .baseUrl(config.getApiUrl())
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    public boolean isEnabled() {
        return config.isEnabled()
                && config.getApiKey() != null && !config.getApiKey().isBlank();
    }

    /**
     * Look up a SuperOps asset by computer name using the public MSP API.
     *
     * @param computerName the hostname to search for
     * @return the SuperOps asset ID, or null if not found
     */
    public String resolveAssetId(String computerName) {
        if (!isEnabled()) return null;

        try {
            String query = """
                    query($input: ListInfoInput!) {
                      getAssetList(input: $input) {
                        assets { assetId name }
                        listInfo { totalCount }
                      }
                    }
                    """;

            Map<String, Object> variables = Map.of(
                    "input", Map.of(
                            "page", 1,
                            "pageSize", 5,
                            "condition", Map.of(
                                    "joinOperator", "AND",
                                    "operands", List.of(
                                            Map.of("attribute", "name", "operator", "is", "value", computerName)
                                    )
                            )
                    )
            );

            String body = objectMapper.writeValueAsString(Map.of("query", query, "variables", variables));

            String responseBody = callApi(body, 30);
            if (responseBody == null) return null;

            JsonNode assets = objectMapper.readTree(responseBody)
                    .path("data").path("getAssetList").path("assets");

            if (assets.isArray() && !assets.isEmpty()) {
                String assetId = assets.get(0).path("assetId").asText(null);
                log.info("Resolved computer={} to SuperOps assetId={}", computerName, assetId);
                return assetId;
            }

            log.warn("Computer {} not found in SuperOps", computerName);
            return null;

        } catch (Exception e) {
            log.error("Failed to resolve asset ID for computer={}: {}", computerName, e.getMessage());
            return null;
        }
    }

    /**
     * Get disk summary for an asset, which includes BitLocker volume status.
     * Uses {@code getAssetSummary} → {@code disk} → {@code disks[]}.
     */
    public List<DiskInfo> getAssetDiskSummary(String assetId) {
        if (!isEnabled()) return Collections.emptyList();

        try {
            String query = """
                    query($input: AssetSummaryInput!) {
                      getAssetSummary(input: $input) {
                        disk {
                          disks {
                            drive
                            size
                            freeSize
                            driveUsage
                          }
                          totalSize
                          totalFreeSpace
                        }
                      }
                    }
                    """;

            Map<String, Object> variables = Map.of("input", Map.of("assetId", assetId));
            String body = objectMapper.writeValueAsString(Map.of("query", query, "variables", variables));

            String responseBody = callApi(body, config.getTimeout());
            if (responseBody == null) return Collections.emptyList();

            JsonNode disks = objectMapper.readTree(responseBody)
                    .path("data").path("getAssetSummary").path("disk").path("disks");

            if (!disks.isArray()) return Collections.emptyList();

            List<DiskInfo> results = new ArrayList<>();
            for (JsonNode disk : disks) {
                results.add(new DiskInfo(
                        disk.path("drive").asText(),
                        disk.path("size").asText(),
                        disk.path("freeSize").asText(),
                        disk.path("driveUsage").asDouble()
                ));
            }
            return results;

        } catch (Exception e) {
            log.error("Failed to get disk summary for asset={}: {}", assetId, e.getMessage());
            return Collections.emptyList();
        }
    }

    /**
     * Get basic asset info by ID.
     */
    public AssetInfo getAssetInfo(String assetId) {
        if (!isEnabled()) return null;

        try {
            String query = """
                    query($input: AssetInput!) {
                      getAsset(input: $input) {
                        assetId
                        name
                        customFields(fields: ["bitLockerStatus", "status", "platform"])
                      }
                    }
                    """;

            Map<String, Object> variables = Map.of("input", Map.of("assetId", assetId));
            String body = objectMapper.writeValueAsString(Map.of("query", query, "variables", variables));

            String responseBody = callApi(body, 30);
            if (responseBody == null) return null;

            JsonNode asset = objectMapper.readTree(responseBody).path("data").path("getAsset");
            if (asset.isMissingNode()) return null;

            return new AssetInfo(
                    asset.path("assetId").asText(),
                    asset.path("name").asText(),
                    asset.path("customFields").toString()
            );

        } catch (Exception e) {
            log.error("Failed to get asset info for {}: {}", assetId, e.getMessage());
            return null;
        }
    }

    private String callApi(String body, int timeoutSeconds) {
        return webClient.post()
                .header("Authorization", "Bearer " + config.getApiKey())
                .header("CustomerSubDomain", config.getSubdomain())
                .bodyValue(body)
                .retrieve()
                .bodyToMono(String.class)
                .timeout(Duration.ofSeconds(timeoutSeconds))
                .block();
    }

    public record DiskInfo(String drive, String size, String freeSize, double driveUsage) {}
    public record AssetInfo(String assetId, String name, String customFields) {}
}
