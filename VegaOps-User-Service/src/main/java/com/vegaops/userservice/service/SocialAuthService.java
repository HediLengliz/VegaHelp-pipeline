package com.vegaops.userservice.service;

import com.vegaops.userservice.dto.response.SocialUserInfo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class SocialAuthService {

    private final RestTemplate restTemplate = new RestTemplate();

    public SocialUserInfo verifyToken(String provider, String token) {
        if ("google".equalsIgnoreCase(provider)) {
            return verifyGoogleToken(token);
        } else if ("microsoft".equalsIgnoreCase(provider)) {
            return verifyMicrosoftToken(token);
        }
        throw new RuntimeException("Unsupported social provider: " + provider);
    }

    private SocialUserInfo verifyGoogleToken(String accessToken) {
        log.info("Verifying Google access token");
        try {
            String url = "https://www.googleapis.com/oauth2/v3/userinfo";

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.GET, entity, Map.class);
            Map<String, Object> body = response.getBody();

            if (body != null && body.containsKey("email")) {
                return SocialUserInfo.builder()
                        .email((String) body.get("email"))
                        .firstName((String) body.get("given_name"))
                        .lastName((String) body.get("family_name"))
                        .providerId((String) body.get("sub"))
                        .provider("GOOGLE")
                        .build();
            }
        } catch (Exception e) {
            log.error("Google token verification failed: {}", e.getMessage());
        }
        throw new RuntimeException("Invalid Google token");
    }

    private SocialUserInfo verifyMicrosoftToken(String accessToken) {
        log.info("Verifying Microsoft access token via Graph API");
        try {
            String url = "https://graph.microsoft.com/v1.0/me";

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(accessToken);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.GET, entity, Map.class);
            Map<String, Object> body = response.getBody();

            if (body != null && (body.containsKey("mail") || body.containsKey("userPrincipalName"))) {
                String email = (String) body.get("mail");
                if (email == null)
                    email = (String) body.get("userPrincipalName");

                return SocialUserInfo.builder()
                        .email(email)
                        .firstName((String) body.get("givenName"))
                        .lastName((String) body.get("surname"))
                        .providerId((String) body.get("id"))
                        .provider("MICROSOFT")
                        .build();
            }
        } catch (Exception e) {
            log.error("Microsoft token verification failed: {}", e.getMessage());
        }
        throw new RuntimeException("Invalid Microsoft token");
    }
}
