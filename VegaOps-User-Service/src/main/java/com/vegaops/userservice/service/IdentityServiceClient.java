package com.vegaops.userservice.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import jakarta.annotation.PostConstruct;
import java.time.Duration;
import java.util.Optional;

// Client to interact with the Identity Service for AD user operations
@Component
@Slf4j
public class IdentityServiceClient {

    @Value("${services.identity.url:http://identity-service:8081}")
    private String identityServiceUrl;

    private WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @PostConstruct
    public void init() {
        this.webClient = WebClient.builder()
                .baseUrl(identityServiceUrl)
                .build();
        log.info("Identity Service client initialized - URL: {}", identityServiceUrl);
    }

   // Fetch AD user status from Identity Service
    public Optional<AdUserInfo> getAdUserStatus(String userIdentifier) {
        try {
            log.info("Fetching AD user status from Identity Service for: {}", userIdentifier);

            String responseBody = webClient.get()
                    .uri("/identity/users/{identifier}/status/live", userIdentifier)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(60))
                    .block();

            if (responseBody == null || responseBody.isEmpty()) {
                log.warn("Empty response from Identity Service for: {}", userIdentifier);
                return Optional.empty();
            }

            JsonNode json = objectMapper.readTree(responseBody);

            boolean found = json.path("found").asBoolean(false);
            if (!found) {
                log.info("AD user not found for identifier: {}", userIdentifier);
                return Optional.empty();
            }

            AdUserInfo info = AdUserInfo.builder()
                    .username(json.path("username").asText(null))
                    .displayName(json.path("displayName").asText(null))
                    .email(json.path("email").asText(null))
                    .department(json.path("department").asText(null))
                    .title(json.path("title").asText(null))
                    .objectGuid(json.path("objectGuid").asText(null))
                    .enabled(json.path("enabled").asBoolean(true))
                    .locked(json.path("locked").asBoolean(false))
                    .found(true)
                    .build();

            log.info("AD user found: {} (objectGuid: {})", info.getUsername(), info.getObjectGuid());
            return Optional.of(info);

        } catch (WebClientResponseException.NotFound e) {
            log.info("AD user not found (404) for: {}", userIdentifier);
            return Optional.empty();
        } catch (Exception e) {
            log.error("Failed to fetch AD user status for {}: {}", userIdentifier, e.getMessage());
            return Optional.empty();
        }
    }

    // Create AD user via Identity Servicelets
    public AdUserCreationResponse createAdUser(String username, String email, String displayName) {
        try {
            log.info("Requesting AD user creation via Identity Service for: {}", username);

            java.util.Map<String, String> request = new java.util.HashMap<>();
            request.put("username", username);
            request.put("email", email);
            request.put("displayName", displayName);

            AdUserCreationResponse response = webClient.post()
                    .uri("/identity/ad-users/create")
                    .bodyValue(request)
                    .retrieve()
                    .bodyToMono(AdUserCreationResponse.class)
                    .timeout(Duration.ofSeconds(120))
                    .block();

            log.info("Identity Service response for user creation: {}", response);
            return response;

        } catch (Exception e) {
            log.error("Failed to create AD user via Identity Service: {}", e.getMessage());
            return AdUserCreationResponse.builder()
                    .success(false)
                    .errorMessage("Exception: " + e.getMessage())
                    .build();
        }
    }

    @lombok.Data
    @lombok.Builder
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class AdUserCreationResponse {
        private boolean success;
        private String objectGuid;
        private String adUsername;
        private String errorMessage;
        private String scriptOutput;
    }

    @lombok.Data
    @lombok.Builder
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class AdUserInfo {
        private String username;
        private String displayName;
        private String email;
        private String department;
        private String title;
        private String objectGuid;
        private boolean enabled;
        private boolean locked;
        private boolean found;
    }
}
