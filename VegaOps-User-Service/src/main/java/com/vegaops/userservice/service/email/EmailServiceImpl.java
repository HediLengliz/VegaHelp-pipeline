package com.vegaops.userservice.service.email;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;

// Email service implementation for sending various types of email messages
@Service
@RequiredArgsConstructor
@Slf4j
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;
    private final EmailTemplateService emailTemplateService;

    @Value("${app.mail.from:noreply@vegaops.com}")
    private String senderEmailAddress;

    @Value("${app.mail.from-name:VegaOps}")
    private String senderDisplayName;

    @Value("${app.base-url:http://localhost:3000}")
    private String applicationBaseUrl;

    @Override
    @Async
    public void sendEmailVerificationMessage(String recipientEmail, String recipientName, String verificationToken) {
        String emailSubject = "Verify your email address - VegaOps";
        String verificationUrl = buildVerificationUrl(verificationToken);
        String emailContent = emailTemplateService.buildEmailVerificationTemplate(recipientName, verificationUrl);

        sendHtmlEmail(recipientEmail, emailSubject, emailContent);
        log.info("Email verification message sent successfully to: {}", recipientEmail);
    }

    @Override
    @Async
    public void sendPasswordResetMessage(String recipientEmail, String recipientName, String resetToken) {
        String emailSubject = "Reset your password - VegaOps";
        String passwordResetUrl = buildPasswordResetUrl(resetToken);
        String emailContent = emailTemplateService.buildPasswordResetTemplate(recipientName, passwordResetUrl);

        sendHtmlEmail(recipientEmail, emailSubject, emailContent);
        log.info("Password reset message sent successfully to: {}", recipientEmail);
    }

    @Override
    @Async
    public void sendOtpCodeMessage(String recipientEmail, String recipientName, String otpCode) {
        String emailSubject = "Your verification code - VegaOps";
        String emailContent = emailTemplateService.buildOtpCodeTemplate(recipientName, otpCode);

        sendHtmlEmail(recipientEmail, emailSubject, emailContent);
        log.info("OTP code message sent successfully to: {}", recipientEmail);
    }

    @Override
    @Async
    public void sendAccountApprovedNotification(String recipientEmail, String recipientName, String username, String loginUrl) {
        String emailSubject = "Your VegaOps account has been approved!";
        String emailContent = emailTemplateService.buildAccountApprovedTemplate(recipientName, username, loginUrl);
        sendHtmlEmail(recipientEmail, emailSubject, emailContent);
        log.info("Account approved notification sent to: {}", recipientEmail);
    }

    @Override
    @Async
    public void sendAccountRejectedNotification(String recipientEmail, String recipientName) {
        String emailSubject = "VegaOps account registration update";
        String emailContent = emailTemplateService.buildAccountRejectedTemplate(recipientName);
        sendHtmlEmail(recipientEmail, emailSubject, emailContent);
        log.info("Account rejected notification sent to: {}", recipientEmail);
    }

    @Override
    @Async
    public void sendPasswordChangedNotification(String recipientEmail, String recipientName) {
        String emailSubject = "Your password has been changed - VegaOps";
        String emailContent = emailTemplateService.buildPasswordChangedTemplate(recipientName);

        sendHtmlEmail(recipientEmail, emailSubject, emailContent);
        log.info("Password changed notification sent successfully to: {}", recipientEmail);
    }

    // Build the full URL for email verification
    private String buildVerificationUrl(String verificationToken) {
        return applicationBaseUrl + "/auth/verify-email?token=" + verificationToken;
    }

    // Build the full URL for password reset
    private String buildPasswordResetUrl(String resetToken) {
        return applicationBaseUrl + "/auth/reset-password?token=" + resetToken;
    }

    // Send an HTML email message
    private void sendHtmlEmail(String recipientEmail, String emailSubject, String htmlContent) {
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper messageHelper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            messageHelper.setFrom(senderEmailAddress, senderDisplayName);
            messageHelper.setTo(recipientEmail);
            messageHelper.setSubject(emailSubject);
            messageHelper.setText(htmlContent, true);

            mailSender.send(mimeMessage);

        } catch (MessagingException | UnsupportedEncodingException exception) {
            log.error("Failed to send email to {}: {}", recipientEmail, exception.getMessage());
            throw new EmailSendingException("Failed to send email to " + recipientEmail, exception);
        }
    }
}
