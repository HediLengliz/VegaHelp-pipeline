package com.vegaops.notification.service;

import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class SmsService {

    @Value("${twilio.account-sid:}")
    private String accountSid;

    @Value("${twilio.auth-token:}")
    private String authToken;

    @Value("${twilio.phone-number:}")
    private String fromPhoneNumber;

    @Value("${twilio.enabled:false}")
    private boolean twilioEnabled;

    @PostConstruct
    public void init() {
        if (twilioEnabled && accountSid != null && authToken != null) {
            try {
                Twilio.init(accountSid, authToken);
                log.info("Twilio SMS service initialized successfully");
            } catch (Exception e) {
                log.error("Failed to initialize Twilio: {}", e.getMessage());
            }
        } else {
            log.warn("Twilio SMS service is disabled or not configured");
        }
    }

    // Send SMS message
    @Async
    public void sendSms(String toPhoneNumber, String content) {
        if (!twilioEnabled) {
            log.warn("SMS sending is disabled. Would have sent to {}: {}", toPhoneNumber, content);
            return;
        }

        try {
            log.info("Sending SMS to: {}", toPhoneNumber);

            Message message = Message.creator(
                    new PhoneNumber(toPhoneNumber),
                    new PhoneNumber(fromPhoneNumber),
                    content
            ).create();

            log.info("SMS sent successfully. SID: {}, Status: {}", message.getSid(), message.getStatus());

        } catch (Exception e) {
            log.error("Failed to send SMS to {}: {}", toPhoneNumber, e.getMessage(), e);
            throw new RuntimeException("Failed to send SMS", e);
        }
    }

    // Send OTP SMS
    public void sendOtpSms(String toPhoneNumber, String otp) {
        String content = String.format("Your VegaOps verification code is: %s. Valid for 10 minutes.", otp);
        sendSms(toPhoneNumber, content);
    }

    // Send account unlocked SMS
    public void sendAccountUnlockedSms(String toPhoneNumber, String username) {
        String content = String.format("Your VegaOps account (%s) has been unlocked. You can now login.", username);
        sendSms(toPhoneNumber, content);
    }

    // Send ticket notification SMS
    public void sendTicketNotificationSms(String toPhoneNumber, String ticketId, String message) {
        String content = String.format("VegaOps Ticket #%s: %s", ticketId, message);
        sendSms(toPhoneNumber, content);
    }
}
