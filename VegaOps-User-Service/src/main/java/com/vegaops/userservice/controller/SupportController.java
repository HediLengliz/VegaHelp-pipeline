package com.vegaops.userservice.controller;

import com.vegaops.userservice.dto.request.SupportRequest;
import jakarta.mail.internet.MimeMessage;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;

@RestController
@RequestMapping("/users/support")
@RequiredArgsConstructor
@Slf4j
public class SupportController {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:noreply@veganext.com}")
    private String fromAddress;

    @Value("${app.mail.from-name:VegaOps Support}")
    private String fromName;

    private static final String SUPPORT_EMAIL = "devops@veganext.com";

    @PostMapping
    public ResponseEntity<Map<String, String>> submitSupportRequest(
            @Valid @RequestBody SupportRequest request) {

        try {
            sendSupportEmail(request);
            sendConfirmationEmail(request);
            log.info("Support request sent from {} ({})", request.getName(), request.getEmail());
            return ResponseEntity.ok(Map.of("message", "Support request submitted successfully"));
        } catch (Exception e) {
            log.error("Failed to send support email from {}: {}", request.getEmail(), e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of("message", "Failed to send support request. Please try again."));
        }
    }

    // ── Internal email to devops@veganext.com ────────────────────────────────

    private void sendSupportEmail(SupportRequest request) throws Exception {
        MimeMessage msg = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");

        helper.setFrom(fromAddress, fromName);
        helper.setTo(SUPPORT_EMAIL);
        helper.setReplyTo(request.getEmail(), request.getName());
        helper.setSubject("[" + request.getPriority() + "] Support Request: " + request.getSubject());

        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("MMM d, yyyy 'at' h:mm a"));

        String priorityColor = switch (request.getPriority().toUpperCase()) {
            case "HIGH"   -> "#dc2626";
            case "LOW"    -> "#16a34a";
            default       -> "#d97706";
        };

        String html = """
            <!DOCTYPE html>
            <html>
            <head><meta charset="UTF-8"></head>
            <body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 0;">
                <tr><td align="center">
                  <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
                    <!-- Header -->
                    <tr>
                      <td style="background:linear-gradient(135deg,#1a6386,#207ba7);padding:32px 40px;">
                        <table width="100%%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td>
                              <p style="margin:0;color:rgba(255,255,255,0.7);font-size:11px;text-transform:uppercase;letter-spacing:1.5px;font-weight:600;">VegaOps Platform</p>
                              <h1 style="margin:6px 0 0;color:#ffffff;font-size:22px;font-weight:700;">New Support Request</h1>
                            </td>
                            <td align="right">
                              <span style="background:%s;color:#fff;padding:6px 14px;border-radius:20px;font-size:12px;font-weight:700;letter-spacing:0.5px;">%s PRIORITY</span>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    <!-- Body -->
                    <tr>
                      <td style="padding:32px 40px;">
                        <table width="100%%" cellpadding="0" cellspacing="0">
                          <!-- Requester info -->
                          <tr>
                            <td style="padding-bottom:24px;border-bottom:1px solid #e2e8f0;">
                              <p style="margin:0 0 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;font-weight:600;">From</p>
                              <p style="margin:0;font-size:16px;font-weight:700;color:#0f172a;">%s</p>
                              <p style="margin:4px 0 0;font-size:13px;color:#64748b;">%s</p>
                            </td>
                          </tr>
                          <!-- Subject -->
                          <tr>
                            <td style="padding:24px 0;border-bottom:1px solid #e2e8f0;">
                              <p style="margin:0 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;font-weight:600;">Subject</p>
                              <p style="margin:0;font-size:17px;font-weight:600;color:#0f172a;">%s</p>
                            </td>
                          </tr>
                          <!-- Description -->
                          <tr>
                            <td style="padding:24px 0;">
                              <p style="margin:0 0 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;font-weight:600;">Description</p>
                              <div style="background:#f8fafc;border-left:3px solid #1a6386;border-radius:0 8px 8px 0;padding:16px 20px;">
                                <p style="margin:0;font-size:14px;line-height:1.7;color:#334155;white-space:pre-wrap;">%s</p>
                              </div>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                      <td style="background:#f8fafc;padding:20px 40px;border-top:1px solid #e2e8f0;">
                        <p style="margin:0;font-size:12px;color:#94a3b8;">Received %s · Reply directly to this email to respond to %s</p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """.formatted(
                priorityColor, request.getPriority().toUpperCase(),
                escapeHtml(request.getName()), escapeHtml(request.getEmail()),
                escapeHtml(request.getSubject()),
                escapeHtml(request.getDescription()),
                timestamp, escapeHtml(request.getName())
        );

        helper.setText(html, true);
        mailSender.send(msg);
    }

    // ── Confirmation email back to the user ───────────────────────────────────

    private void sendConfirmationEmail(SupportRequest request) throws Exception {
        MimeMessage msg = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");

        helper.setFrom(fromAddress, fromName);
        helper.setTo(request.getEmail());
        helper.setSubject("We received your support request — " + request.getSubject());

        String html = """
            <!DOCTYPE html>
            <html>
            <head><meta charset="UTF-8"></head>
            <body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 0;">
                <tr><td align="center">
                  <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
                    <tr>
                      <td style="background:linear-gradient(135deg,#1a6386,#207ba7);padding:32px 40px;text-align:center;">
                        <p style="margin:0;font-size:40px;">✅</p>
                        <h1 style="margin:12px 0 0;color:#ffffff;font-size:22px;font-weight:700;">We got your request!</h1>
                        <p style="margin:8px 0 0;color:rgba(255,255,255,0.75);font-size:14px;">Our team will respond as soon as possible.</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:32px 40px;">
                        <p style="margin:0 0 16px;font-size:15px;color:#334155;">Hi <strong>%s</strong>,</p>
                        <p style="margin:0 0 24px;font-size:14px;color:#64748b;line-height:1.7;">
                          Thank you for contacting VegaNext IT Support. We've received your request and a member of our team will be in touch shortly.
                        </p>
                        <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:20px 24px;margin-bottom:24px;">
                          <p style="margin:0 0 8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#0369a1;">Your request summary</p>
                          <p style="margin:0 0 4px;font-size:14px;font-weight:600;color:#0f172a;">%s</p>
                          <p style="margin:0;font-size:12px;color:#64748b;">Priority: %s</p>
                        </div>
                        <p style="margin:0;font-size:13px;color:#94a3b8;">
                          Need urgent help? Email us directly at
                          <a href="mailto:devops@veganext.com" style="color:#1a6386;text-decoration:none;font-weight:600;">devops@veganext.com</a>
                          or call <strong>1-310-450-6822</strong>.
                        </p>
                      </td>
                    </tr>
                    <tr>
                      <td style="background:#f8fafc;padding:20px 40px;border-top:1px solid #e2e8f0;text-align:center;">
                        <p style="margin:0;font-size:12px;color:#94a3b8;">VegaNext IT Operations · 400 Continental Blvd, El Segundo, CA 90245</p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """.formatted(
                escapeHtml(request.getName()),
                escapeHtml(request.getSubject()),
                request.getPriority()
        );

        helper.setText(html, true);
        mailSender.send(msg);
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}