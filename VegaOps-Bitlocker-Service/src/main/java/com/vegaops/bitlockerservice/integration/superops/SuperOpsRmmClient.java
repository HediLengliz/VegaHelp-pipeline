package com.vegaops.bitlockerservice.integration.superops;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * SuperOps RMM portal client for retrieving BitLocker info directly.
 *
 * Uses the internal RMM GraphQL API at {@code POST <portalUrl>/rmm-web/rmm/api}
 * with session cookie authentication (app-token + app-csrf).
 *
 * Query: {@code getAssetBitlockerInfo(assetId)} returns drive-level encryption
 * status, lock status, encryption method, and recovery keys.
 */
@Component
@Slf4j
public class SuperOpsRmmClient {

    private final SuperOpsConfig config;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final WebClient webClient;

    public SuperOpsRmmClient(SuperOpsConfig config, WebClient.Builder webClientBuilder) {
        this.config = config;
        this.webClient = webClientBuilder.build();
    }

    public boolean isEnabled() {
        SuperOpsConfig.Rmm rmm = config.getRmm();
        if (!rmm.isEnabled()
                || rmm.getPortalUrl() == null || rmm.getPortalUrl().isBlank()
                || rmm.getAppToken() == null || rmm.getAppToken().isBlank()
                || rmm.getCsrfToken() == null || rmm.getCsrfToken().isBlank()) {
            return false;
        }

        // Disable if cookies are expired
        if (areCookiesExpired()) {
            log.warn("SuperOps RMM cookies have expired — disabling RMM client. "
                    + "Run scripts/refresh-rmm-cookies.sh to update.");
            return false;
        }

        return true;
    }

    /** Check if cookies are expired based on configured expiry date. */
    public boolean areCookiesExpired() {
        String expiry = config.getRmm().getCookieExpiry();
        if (expiry == null || expiry.isBlank()) return false; // no expiry set = assume valid
        try {
            return LocalDate.parse(expiry).isBefore(LocalDate.now());
        } catch (Exception e) {
            log.warn("Invalid cookie-expiry date format: {} — expected ISO date (e.g. 2027-04-14)", expiry);
            return false;
        }
    }

    /** Returns days until cookies expire, or -1 if no expiry is configured. */
    public long daysUntilCookieExpiry() {
        String expiry = config.getRmm().getCookieExpiry();
        if (expiry == null || expiry.isBlank()) return -1;
        try {
            return ChronoUnit.DAYS.between(LocalDate.now(), LocalDate.parse(expiry));
        } catch (Exception e) {
            return -1;
        }
    }

    /** Health status for the RMM cookie auth. */
    public Map<String, Object> getCookieHealth() {
        Map<String, Object> health = new LinkedHashMap<>();
        health.put("enabled", config.getRmm().isEnabled());
        health.put("portalUrl", config.getRmm().getPortalUrl());
        health.put("cookieExpiry", config.getRmm().getCookieExpiry());

        long daysLeft = daysUntilCookieExpiry();
        health.put("daysUntilExpiry", daysLeft);

        if (areCookiesExpired()) {
            health.put("status", "EXPIRED");
            health.put("message", "Cookies expired — run scripts/refresh-rmm-cookies.sh");
        } else if (daysLeft >= 0 && daysLeft <= 30) {
            health.put("status", "EXPIRING_SOON");
            health.put("message", "Cookies expire in " + daysLeft + " days — refresh soon");
        } else if (daysLeft < 0) {
            health.put("status", "NO_EXPIRY_SET");
            health.put("message", "No cookie expiry configured — set SUPEROPS_RMM_COOKIE_EXPIRY");
        } else {
            health.put("status", "OK");
            health.put("message", "Cookies valid for " + daysLeft + " more days");
        }
        return health;
    }

    /**
     * Get BitLocker info for an asset directly from the SuperOps RMM portal.
     *
     * @param assetId the SuperOps asset ID
     * @return list of drive-level BitLocker info, or empty list on failure
     */
    public List<BitLockerDriveInfo> getAssetBitlockerInfo(String assetId) {
        if (!isEnabled()) {
            log.debug("RMM client disabled — skipping getAssetBitlockerInfo");
            return Collections.emptyList();
        }

        try {
            String query = """
                    query ($assetId: ID!) {
                      getAssetBitlockerInfo(assetId: $assetId) {
                        drive
                        protStatus
                        protStatusEnum { key value }
                        volumeStatus
                        volumeStatusEnum { key value }
                        lockStatus
                        lockStatusEnum { key value }
                        encMethod
                        recoveryKeys
                      }
                    }
                    """;

            Map<String, Object> payload = Map.of(
                    "query", query,
                    "variables", Map.of("assetId", assetId)
            );

            String body = objectMapper.writeValueAsString(payload);
            String responseBody = callRmmApi(body);
            if (responseBody == null) return Collections.emptyList();

            JsonNode root = objectMapper.readTree(responseBody);

            // Check for GraphQL errors
            if (root.has("errors") && root.get("errors").isArray() && !root.get("errors").isEmpty()) {
                log.warn("RMM API returned errors for asset {}: {}", assetId, root.get("errors"));
                return Collections.emptyList();
            }

            JsonNode infoArray = root.path("data").path("getAssetBitlockerInfo");
            if (!infoArray.isArray() || infoArray.isEmpty()) {
                log.info("No BitLocker info returned from RMM for asset {}", assetId);
                return Collections.emptyList();
            }

            List<BitLockerDriveInfo> results = new ArrayList<>();
            for (JsonNode driveNode : infoArray) {
                List<String> recoveryKeys = new ArrayList<>();
                JsonNode keysNode = driveNode.path("recoveryKeys");
                if (keysNode.isArray()) {
                    for (JsonNode key : keysNode) {
                        recoveryKeys.add(key.asText());
                    }
                } else if (keysNode.isTextual() && !keysNode.asText().isBlank()) {
                    recoveryKeys.add(keysNode.asText());
                }

                results.add(new BitLockerDriveInfo(
                        driveNode.path("drive").asText(null),
                        driveNode.path("protStatus").asText(null),
                        extractEnumValue(driveNode, "protStatusEnum"),
                        driveNode.path("volumeStatus").asText(null),
                        extractEnumValue(driveNode, "volumeStatusEnum"),
                        driveNode.path("lockStatus").asText(null),
                        extractEnumValue(driveNode, "lockStatusEnum"),
                        driveNode.path("encMethod").asText(null),
                        recoveryKeys
                ));
            }

            log.info("RMM API returned {} drive(s) with BitLocker info for asset {}", results.size(), assetId);
            return results;

        } catch (Exception e) {
            log.error("RMM getAssetBitlockerInfo failed for asset {}: {}", assetId, e.getMessage());
            return Collections.emptyList();
        }
    }

    private String callRmmApi(String body) {
        SuperOpsConfig.Rmm rmm = config.getRmm();
        String portalUrl = rmm.getPortalUrl().replaceAll("/$", "");

        String cookieHeader = "app-token=" + rmm.getAppToken()
                + "; app-csrf=" + rmm.getCsrfToken();

        return webClient.post()
                .uri(portalUrl + "/rmm-web/rmm/api")
                .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .header("CustomerSubDomain", config.getSubdomain())
                .header("X-CSRF-TOKEN", rmm.getCsrfToken())
                .header(HttpHeaders.COOKIE, cookieHeader)
                .bodyValue(body)
                .retrieve()
                .bodyToMono(String.class)
                .timeout(Duration.ofSeconds(config.getTimeout()))
                .block();
    }

    private String extractEnumValue(JsonNode node, String enumField) {
        JsonNode enumNode = node.path(enumField);
        if (enumNode.isMissingNode() || enumNode.isNull()) return null;
        return enumNode.path("value").asText(null);
    }

    public record BitLockerDriveInfo(
            String drive,
            String protStatus,
            String protStatusLabel,
            String volumeStatus,
            String volumeStatusLabel,
            String lockStatus,
            String lockStatusLabel,
            String encMethod,
            List<String> recoveryKeys
    ) {
        public boolean hasRecoveryKeys() {
            return recoveryKeys != null && !recoveryKeys.isEmpty();
        }
    }
}
