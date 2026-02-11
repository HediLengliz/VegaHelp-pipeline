package com.vegaops.userservice.service.otp;

import com.vegaops.userservice.domain.OtpVerification;
import com.vegaops.userservice.domain.entity.User;
import com.vegaops.userservice.repository.OtpVerificationRepository;
import com.vegaops.userservice.repository.UserRepository;
import com.vegaops.userservice.service.email.EmailService;
import com.vegaops.userservice.service.token.TokenGeneratorService;
import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import jakarta.annotation.PostConstruct;
import jakarta.ws.rs.BadRequestException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springdoc.api.OpenApiResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

//
@Service
@RequiredArgsConstructor
@Slf4j
public class OtpServiceImpl implements OtpService {

    private static final int OTP_CODE_LENGTH = 6;

    private final OtpVerificationRepository otpVerificationRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final TokenGeneratorService tokenGeneratorService;

    @Value("${app.otp.expiry-minutes:5}")
    private int otpExpiryMinutes;

    @Value("${app.otp.max-attempts:3}")
    private int maximumVerificationAttempts;

    @Value("${twilio.account-sid:}")
    private String twilioAccountSid;

    @Value("${twilio.auth-token:}")
    private String twilioAuthToken;

    @Value("${twilio.phone-number:}")
    private String twilioFromNumber;

    @PostConstruct
    public void initTwilio() {
        if (twilioAccountSid != null && !twilioAccountSid.isEmpty() &&
                twilioAuthToken != null && !twilioAuthToken.isEmpty()) {
            Twilio.init(twilioAccountSid, twilioAuthToken);
            log.info("Twilio initialized for SMS OTP");
        } else {
            log.warn("Twilio credentials missing. SMS OTP will be log-only.");
        }
    }

    @Override
    @Transactional
    public void sendOtpToUser(UUID userId) {
        User userToVerify = findUserByIdOrThrow(userId);

        validateUserHasPhoneNumber(userToVerify);

        invalidateExistingOtpRecordsForUser(userId);

        String generatedOtpCode = tokenGeneratorService.generateNumericOtp(OTP_CODE_LENGTH);

        OtpVerification otpVerificationRecord = createAndSaveOtpVerification(userToVerify, generatedOtpCode);

        sendOtpViaAvailableChannels(userToVerify, generatedOtpCode);

        log.info("OTP sent successfully to user with ID: {}", userId);
    }

    @Override
    @Transactional
    public void sendOtpToPhoneNumber(String phoneNumber) {
        User userWithPhoneNumber = findUserByPhoneNumberOrThrow(phoneNumber);

        sendOtpToUser(userWithPhoneNumber.getId());
    }

    @Override
    @Transactional
    public boolean verifyOtpForUser(UUID userId, String otpCode) {
        OtpVerification otpVerificationRecord = findLatestValidOtpForUserOrThrow(userId);

        validateOtpNotExceededMaxAttempts(otpVerificationRecord);

        if (!isOtpCodeMatching(otpVerificationRecord, otpCode)) {
            handleFailedVerificationAttempt(otpVerificationRecord);
            return false;
        }

        markOtpAsVerified(otpVerificationRecord);
        markUserPhoneAsVerified(userId);

        log.info("Phone verified successfully for user with ID: {}", userId);
        return true;
    }

    @Override
    @Transactional
    public boolean verifyOtpForPhoneNumber(String phoneNumber, String otpCode) {
        User userWithPhoneNumber = findUserByPhoneNumberOrThrow(phoneNumber);

        return verifyOtpForUser(userWithPhoneNumber.getId(), otpCode);
    }

    @Override
    @Transactional
    public void cleanupExpiredOtpRecords() {
        LocalDateTime currentTime = LocalDateTime.now();
        otpVerificationRepository.deleteExpiredOtps(currentTime);
        log.debug("Cleaned up expired OTP records");
    }

    // find user by id
    private User findUserByIdOrThrow(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new OpenApiResourceNotFoundException("User not found with ID: " + userId));
    }

    // find user by phone number
    private User findUserByPhoneNumberOrThrow(String phoneNumber) {
        return userRepository.findByPhoneNumber(phoneNumber)
                .orElseThrow(() -> new OpenApiResourceNotFoundException(
                        "No account found with phone number: " + maskPhoneNumber(phoneNumber)));
    }

    // find latest valid OTP for user or throw BadRequestException
    private OtpVerification findLatestValidOtpForUserOrThrow(UUID userId) {
        LocalDateTime currentTime = LocalDateTime.now();
        return otpVerificationRepository.findLatestValidOtp(userId, currentTime)
                .orElseThrow(() -> new BadRequestException(
                        "No valid OTP found. Please request a new verification code."));
    }

    // check if user has registered with a phone number
    private void validateUserHasPhoneNumber(User user) {
        if (user.getPhoneNumber() == null || user.getPhoneNumber().isBlank()) {
            throw new BadRequestException("Phone number not registered for user: " + user.getUsername());
        }
    }

    // validate otp so it dosent exceed max attempts
    private void validateOtpNotExceededMaxAttempts(OtpVerification otpVerification) {
        if (otpVerification.hasExceededAttempts()) {
            throw new BadRequestException(
                    "Maximum verification attempts exceeded. Please request a new verification code.");
        }
    }

    // inva
    private void invalidateExistingOtpRecordsForUser(UUID userId) {
        otpVerificationRepository.deleteUnverifiedByUserId(userId);
    }

    // create and save otp verif
    private OtpVerification createAndSaveOtpVerification(User user, String otpCode) {
        LocalDateTime otpExpirationTime = LocalDateTime.now().plusMinutes(otpExpiryMinutes);

        OtpVerification otpVerification = OtpVerification.builder()
                .userId(user.getId())
                .phoneNumber(user.getPhoneNumber())
                .otp(otpCode)
                .maxAttempts(maximumVerificationAttempts)
                .expiresAt(otpExpirationTime)
                .build();

        return otpVerificationRepository.save(otpVerification);
    }

    // send one time token to available channels
    private void sendOtpViaAvailableChannels(User user, String otpCode) {
        // Send via SMS (in production, integrate with Twilio/AWS SNS)
        sendOtpViaSms(user.getPhoneNumber(), otpCode);

        // In development mode, also send via email for easy testing
        sendOtpViaEmailForDevelopment(user, otpCode);
    }

    // Send OTP via SMS TODO: Integrate with real SMS gateway in production
    private void sendOtpViaSms(String phoneNumber, String otpCode) {
        if (twilioAccountSid != null && !twilioAccountSid.isEmpty()) {
            try {
                // Ensure phone number is in E.164 format (starts with +)
                String formattedNumber = phoneNumber.startsWith("+") ? phoneNumber : "+" + phoneNumber;

                Message.creator(
                        new PhoneNumber(formattedNumber),
                        new PhoneNumber(twilioFromNumber),
                        "Your VegaOps verification code is: " + otpCode)
                        .create();
                log.info("📱 Twilio SMS sent successfully to {}", maskPhoneNumber(phoneNumber));
            } catch (Exception e) {
                log.error("Failed to send SMS via Twilio to {}: {}", maskPhoneNumber(phoneNumber), e.getMessage());
                // Fallback to log in case of Twilio error
                log.info("📱 [FALLBACK-LOG] SMS OTP for {}: {}", maskPhoneNumber(phoneNumber), otpCode);
            }
        } else {
            log.info("📱 [LOG-ONLY] SMS OTP for {}: {}", maskPhoneNumber(phoneNumber), otpCode);
        }
    }

    // Send OTP via email for development/testing
    private void sendOtpViaEmailForDevelopment(User user, String otpCode) {
        if (user.getEmail() != null && !user.getEmail().isBlank()) {
            String recipientName = determineRecipientName(user);
            emailService.sendOtpCodeMessage(user.getEmail(), recipientName, otpCode);
        }
    }

    // Check if provided OTP code matches the stored OTP
    private boolean isOtpCodeMatching(OtpVerification otpVerification, String providedOtpCode) {
        return otpVerification.getOtp().equals(providedOtpCode);
    }

    // Handle failed verification attempt
    private void handleFailedVerificationAttempt(OtpVerification otpVerification) {
        otpVerification.incrementAttempts();
        otpVerificationRepository.save(otpVerification);

        int remainingAttempts = otpVerification.getMaxAttempts() - otpVerification.getAttempts();

        if (remainingAttempts > 0) {
            throw new BadRequestException(
                    String.format("Invalid verification code. %d attempt(s) remaining.", remainingAttempts));
        } else {
            throw new BadRequestException(
                    "Maximum verification attempts exceeded. Please request a new verification code.");
        }
    }

    // Mark OTP as verified
    private void markOtpAsVerified(OtpVerification otpVerification) {
        otpVerification.setVerifiedAt(LocalDateTime.now());
        otpVerificationRepository.save(otpVerification);
    }

    // Mark user's phone as verified
    private void markUserPhoneAsVerified(UUID userId) {
        User user = findUserByIdOrThrow(userId);
        user.setPhoneVerified(true);
        userRepository.save(user);
    }

    // Determine recipient name for email personalization
    private String determineRecipientName(User user) {
        if (user.getFirstName() != null && !user.getFirstName().isBlank()) {
            return user.getFirstName();
        }
        return user.getUsername();
    }

    // Mask phone number for logging (security)
    private String maskPhoneNumber(String phoneNumber) {
        if (phoneNumber == null || phoneNumber.length() < 4) {
            return "****";
        }
        int phoneNumberLength = phoneNumber.length();
        String lastFourDigits = phoneNumber.substring(phoneNumberLength - 4);
        return "****" + lastFourDigits;
    }
}
