package com.vegaops.userservice.service.token;

// Service interface for generating secure tokens and OTPs.
public interface TokenGeneratorService {

    // Generate a secure random token (URL-safe Base64 encoded).
    String generateSecureToken();

    // Generate a numeric OTP (One-Time Password) with specified length.
    String generateNumericOtp(int length);
}