package com.vegaops.userservice.service.verification;

import java.util.UUID;

public interface EmailVerificationService {

    void sendVerificationEmail(UUID userId);

    void sendVerificationEmailByAddress(String emailAddress);

    boolean verifyEmailWithToken(String verificationToken);
}
