package com.vegaops.userservice.service.otp;

import java.util.UUID;

public interface OtpService {

    void sendOtpToUser(UUID userId);

    void sendOtpToPhoneNumber(String phoneNumber);

    boolean verifyOtpForUser(UUID userId, String otpCode);

    boolean verifyOtpForPhoneNumber(String phoneNumber, String otpCode);

    void cleanupExpiredOtpRecords();
}
