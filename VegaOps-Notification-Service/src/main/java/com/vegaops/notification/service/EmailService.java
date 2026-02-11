package com.vegaops.notification.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.util.Map;

@Service
@Slf4j
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;

    @Value("${spring.mail.username:noreply@vegaops.com}")
    private String fromEmail;

    @Value("${app.name:VegaOps}")
    private String appName;

    // Send simple text email
    @Async
    public void sendSimpleEmail(String to, String subject, String content) {
        try {
            log.info("Sending simple email to: {}", to);

            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(content);

            mailSender.send(message);
            log.info("Simple email sent successfully to: {}", to);

        } catch (Exception e) {
            log.error("Failed to send simple email to {}: {}", to, e.getMessage(), e);
            throw new RuntimeException("Failed to send email", e);
        }
    }

    // Send HTML email
    @Async
    public void sendHtmlEmail(String to, String subject, String htmlContent) {
        try {
            log.info("Sending HTML email to: {}", to);

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);

            mailSender.send(message);
            log.info("HTML email sent successfully to: {}", to);

        } catch (MessagingException e) {
            log.error("Failed to send HTML email to {}: {}", to, e.getMessage(), e);
            throw new RuntimeException("Failed to send HTML email", e);
        }
    }

    // Send templated email using Thymeleaf
    @Async
    public void sendTemplatedEmail(String to, String subject, String templateName, Object templateData) {
        try {
            log.info("Sending templated email to: {} using template: {}", to, templateName);

            Context context = new Context();

            if (templateData instanceof Map) {
                ((Map<?, ?>) templateData).forEach((key, value) ->
                    context.setVariable(key.toString(), value)
                );
            }

            context.setVariable("appName", appName);

            String htmlContent = templateEngine.process(templateName, context);

            sendHtmlEmail(to, subject, htmlContent);

        } catch (Exception e) {
            log.error("Failed to send templated email to {}: {}", to, e.getMessage(), e);
            throw new RuntimeException("Failed to send templated email", e);
        }
    }

    // Send welcome email
    public void sendWelcomeEmail(String to, String username) {
        Map<String, Object> data = Map.of(
                "username", username,
                "loginUrl", "http://localhost:3000/login"
        );

        sendTemplatedEmail(to, "Welcome to " + appName, "welcome-email", data);
    }

    // Send password reset email
    public void sendPasswordResetEmail(String to, String resetToken) {
        Map<String, Object> data = Map.of(
                "resetUrl", "http://localhost:3000/reset-password?token=" + resetToken
        );

        sendTemplatedEmail(to, "Password Reset Request", "password-reset-email", data);
    }

    // Send account unlocked notification
    public void sendAccountUnlockedEmail(String to, String username) {
        Map<String, Object> data = Map.of(
                "username", username
        );

        sendTemplatedEmail(to, "Your Account Has Been Unlocked", "account-unlocked-email", data);
    }

    // Send ticket created notification
    public void sendTicketCreatedEmail(String to, String ticketId, String title) {
        Map<String, Object> data = Map.of(
                "ticketId", ticketId,
                "title", title,
                "ticketUrl", "http://localhost:3000/tickets/" + ticketId
        );

        sendTemplatedEmail(to, "Ticket Created: #" + ticketId, "ticket-created-email", data);
    }

    // Send ticket assigned notification
    public void sendTicketAssignedEmail(String to, String ticketId, String title) {
        Map<String, Object> data = Map.of(
                "ticketId", ticketId,
                "title", title,
                "ticketUrl", "http://localhost:3000/tickets/" + ticketId
        );

        sendTemplatedEmail(to, "Ticket Assigned: #" + ticketId, "ticket-assigned-email", data);
    }
}
