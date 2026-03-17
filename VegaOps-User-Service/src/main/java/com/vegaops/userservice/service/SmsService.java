package com.vegaops.userservice.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

// SMS service — sends via Twilio when configured, otherwise logs.
@Service
@Slf4j
public class SmsService {

    @Value("${twilio.account-sid:}")
    private String accountSid;

    @Value("${twilio.auth-token:}")
    private String authToken;

    @Value("${twilio.phone-number:}")
    private String fromNumber;

    @Async
    public void sendAccountApprovedSms(String toPhone, String firstName, String username) {
        if (toPhone == null || toPhone.isBlank()) return;
        String message = String.format(
                "Hi %s, your VegaOps account (%s) has been approved! You can now sign in at the portal.",
                firstName, username);
        send(toPhone, message);
    }

    @Async
    public void sendAccountRejectedSms(String toPhone, String firstName) {
        if (toPhone == null || toPhone.isBlank()) return;
        String message = String.format(
                "Hi %s, your VegaOps account registration was not approved. Please contact your IT administrator for details.",
                firstName);
        send(toPhone, message);
    }

    private void send(String to, String body) {
        if (accountSid == null || accountSid.isBlank() || authToken == null || authToken.isBlank()) {
            log.info("[SMS - not configured] To: {} | Message: {}", to, body);
            return;
        }
        try {
            String url = "https://api.twilio.com/2010-04-01/Accounts/" + accountSid + "/Messages.json";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            headers.setBasicAuth(accountSid, authToken);

            MultiValueMap<String, String> params = new LinkedMultiValueMap<>();
            params.add("To", to);
            params.add("From", fromNumber);
            params.add("Body", body);

            RestTemplate restTemplate = new RestTemplate();
            restTemplate.exchange(url, HttpMethod.POST, new HttpEntity<>(params, headers), String.class);
            log.info("SMS sent to: {}", to);
        } catch (Exception e) {
            log.warn("Failed to send SMS to {}: {}", to, e.getMessage());
        }
    }
}
