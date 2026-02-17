package com.vegaops.userservice.service.verification;

public interface PasswordResetService {

    void initiatePasswordReset(String email);

    boolean isResetTokenValid(String token);

    void resetPasswordWithToken(String token, String newPassword);
}
