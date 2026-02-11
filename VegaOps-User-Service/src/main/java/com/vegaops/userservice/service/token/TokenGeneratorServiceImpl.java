package com.vegaops.userservice.service.token;

import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Base64;

// Implementation of TokenGeneratorService for generating secure tokens. Follows Single Responsibility Principle - handl...
@Service
public class TokenGeneratorServiceImpl implements TokenGeneratorService {

    private static final int TOKEN_BYTE_LENGTH = 32;
    private final SecureRandom secureRandomGenerator;

    public TokenGeneratorServiceImpl() {
        this.secureRandomGenerator = new SecureRandom();
    }

    @Override
    public String generateSecureToken() {
        byte[] randomBytes = new byte[TOKEN_BYTE_LENGTH];
        secureRandomGenerator.nextBytes(randomBytes);

        String encodedToken = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        return encodedToken;
    }

    @Override
    public String generateNumericOtp(int numberOfDigits) {
        if (numberOfDigits <= 0 || numberOfDigits > 10) {
            throw new IllegalArgumentException("Number of digits must be between 1 and 10");
        }

        StringBuilder otpBuilder = new StringBuilder(numberOfDigits);

        for (int digitIndex = 0; digitIndex < numberOfDigits; digitIndex++) {
            int randomDigit = secureRandomGenerator.nextInt(10);
            otpBuilder.append(randomDigit);
        }

        return otpBuilder.toString();
    }
}
