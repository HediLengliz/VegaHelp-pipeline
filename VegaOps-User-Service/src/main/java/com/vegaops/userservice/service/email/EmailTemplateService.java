package com.vegaops.userservice.service.email;

public interface EmailTemplateService {

    String buildEmailVerificationTemplate(String recipientName, String verificationUrl);

    String buildPasswordResetTemplate(String recipientName, String resetUrl);

    String buildOtpCodeTemplate(String recipientName, String otpCode);

    String buildPasswordChangedTemplate(String recipientName);

    String buildAccountApprovedTemplate(String recipientName, String username, String loginUrl);

    String buildAccountRejectedTemplate(String recipientName);
}
