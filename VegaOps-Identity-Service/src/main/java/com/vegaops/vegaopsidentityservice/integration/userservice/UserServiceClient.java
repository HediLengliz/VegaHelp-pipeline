package com.vegaops.vegaopsidentityservice.integration.userservice;

import com.vegaops.vegaopsidentityservice.integration.userservice.dto.PageResponse;
import com.vegaops.vegaopsidentityservice.integration.userservice.dto.UserServiceResponse;
import com.vegaops.vegaopsidentityservice.integration.userservice.dto.UserServiceUserDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class UserServiceClient {
    private final RestClient restClient;

    @Value("${integration.user-service.base-url:http://user-service:8085}")
    private String baseUrl;

    @Value("${integration.user-service.api-token:}")
    private String apiToken;

    @Value("${security.default-staff-password:${DEFAULT_STAFF_PASSWORD:}}")
    private String defaultStaffPassword;

    public PageResponse<UserServiceUserDto> fetchUsers(int page, int size) {
        RestClient.RequestHeadersSpec<?> spec = restClient.get()
                .uri(String.format("%s/users/internal?page=%d&size=%d", baseUrl, page, size));

        if (apiToken != null && !apiToken.isBlank()) {
            spec = spec.header(HttpHeaders.AUTHORIZATION, "Bearer " + apiToken);
        }

        UserServiceResponse<PageResponse<UserServiceUserDto>> response = spec.retrieve()
                .body(new ParameterizedTypeReference<>() {});

        if (response == null || !response.isSuccess()) {
            String message = response != null ? response.getMessage() : "No response from user service";
            throw new IllegalStateException("User service sync failed: " + message);
        }

        return response.getData();
    }

    /**
     * Create a new user in the User Service.
     *
     * @param username  login username
     * @param email     user email (also used as UPN)
     * @param firstName first name
     * @param lastName  last name
     * @param role      app role (e.g. "ADMIN", "IT_SUPPORT")
     * @return the created user DTO, or null on failure
     */
    public UserServiceUserDto createUser(String username, String email,
                                         String firstName, String lastName,
                                         String role, String password) {
        return createUser(username, email, firstName, lastName, role, password, null, null, null, null, null);
    }

    public UserServiceUserDto createUser(String username, String email,
                                         String firstName, String lastName,
                                         String role, String password,
                                         String adUsername, String adObjectGuid,
                                         String adDisplayName, String adDepartment, String adJobTitle) {
        try {
            Map<String, String> payload = new java.util.HashMap<>(Map.of(
                    "username", username,
                    "email", email,
                    "firstName", firstName != null ? firstName : "",
                    "lastName", lastName != null ? lastName : "",
                    "role", role != null ? role : "IT_SUPPORT",
                    "password", password != null && !password.isBlank() ? password : defaultStaffPassword
            ));
            if (adUsername  != null) payload.put("adUsername",  adUsername);
            if (adObjectGuid!= null) payload.put("adObjectGuid", adObjectGuid);
            if (adDisplayName!=null) payload.put("adDisplayName", adDisplayName);
            if (adDepartment != null) payload.put("adDepartment", adDepartment);
            if (adJobTitle   != null) payload.put("adJobTitle",   adJobTitle);

            RestClient.RequestBodySpec spec = restClient.post()
                    .uri(baseUrl + "/users/internal/provision")
                    .contentType(MediaType.APPLICATION_JSON);

            if (apiToken != null && !apiToken.isBlank()) {
                spec = spec.header(HttpHeaders.AUTHORIZATION, "Bearer " + apiToken);
            }

            UserServiceResponse<UserServiceUserDto> response = spec
                    .body(payload)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            if (response != null && response.isSuccess() && response.getData() != null) {
                log.info("Created VegaOps app user: {}", email);
                return response.getData();
            }
            log.warn("User Service createUser returned non-success for {}: {}",
                    email, response != null ? response.getMessage() : "null response");
            return null;
        } catch (Exception e) {
            log.error("Failed to create user {} in User Service: {}", email, e.getMessage());
            return null;
        }
    }
}

