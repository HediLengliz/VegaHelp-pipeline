package com.vegaops.userservice.config;

import com.vegaops.userservice.service.otp.OtpService;
import com.vegaops.userservice.repository.VerificationTokenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

// Scheduled tasks for cleanup operations. Runs periodic cleanup of expired tokens and OTPs.
@Configuration
@EnableScheduling
@RequiredArgsConstructor
@Slf4j
public class ScheduledTasks {

    private final VerificationTokenRepository verificationTokenRepository;
    private final OtpService otpService;

    // Clean up expired verification tokens every hour Runs at minute 0 of every hour
    @Scheduled(cron = "0 0 * * * *")
    @Transactional
    public void cleanupExpiredVerificationTokens() {
        log.debug("Starting scheduled cleanup of expired verification tokens");
        
        LocalDateTime currentTime = LocalDateTime.now();
        verificationTokenRepository.deleteExpiredTokens(currentTime);
        
        log.debug("Completed cleanup of expired verification tokens");
    }

    // Clean up expired OTP records every 15 minutes Runs at minutes 0, 15, 30, and 45 of every hour
    @Scheduled(cron = "0 0/15 * * * *")
    public void cleanupExpiredOtpRecords() {
        log.debug("Starting scheduled cleanup of expired OTP records");
        
        otpService.cleanupExpiredOtpRecords();
        
        log.debug("Completed cleanup of expired OTP records");
    }
}
