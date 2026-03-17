package com.vegaops.userservice.service.email;

// Service interface for sending various types of email notifications to users
public interface EmailService {

    // send email verification email
    void sendEmailVerificationMessage(String recipientEmail, String recipientName, String verificationToken);

    // send password reset email
    void sendPasswordResetMessage(String recipientEmail, String recipientName, String resetToken);

    // send OTP code email
    void sendOtpCodeMessage(String recipientEmail, String recipientName, String otpCode);

    // send password changed notification email
    void sendPasswordChangedNotification(String recipientEmail, String recipientName);

    // send account approved notification email
    void sendAccountApprovedNotification(String recipientEmail, String recipientName, String username, String loginUrl);

    // send account rejected notification email
    void sendAccountRejectedNotification(String recipientEmail, String recipientName);
}
