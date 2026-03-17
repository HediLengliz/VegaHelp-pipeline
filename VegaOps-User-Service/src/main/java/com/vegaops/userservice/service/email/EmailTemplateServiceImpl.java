package com.vegaops.userservice.service.email;

import org.springframework.stereotype.Service;

@Service
public class EmailTemplateServiceImpl implements EmailTemplateService {

    @Override
    public String buildEmailVerificationTemplate(String recipientName, String verificationUrl) {
        return """
                <html>
                <body style="font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4;">
                  <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
                    <h2 style="color: #333;">Verify Your Email Address</h2>
                    <p>Hi %s,</p>
                    <p>Thank you for registering with VegaOps. Please click the button below to verify your email address:</p>
                    <p style="text-align: center; margin: 30px 0;">
                      <a href="%s" style="background-color: #4CAF50; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-size: 16px;">Verify Email</a>
                    </p>
                    <p>Or copy and paste this link into your browser:</p>
                    <p style="word-break: break-all; color: #666;">%s</p>
                    <p>This link will expire in 24 hours.</p>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                    <p style="color: #999; font-size: 12px;">If you did not create an account, please ignore this email.</p>
                  </div>
                </body>
                </html>
                """.formatted(recipientName, verificationUrl, verificationUrl);
    }

    @Override
    public String buildPasswordResetTemplate(String recipientName, String resetUrl) {
        return """
                <html>
                <body style="font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4;">
                  <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
                    <h2 style="color: #333;">Reset Your Password</h2>
                    <p>Hi %s,</p>
                    <p>We received a request to reset your password. Click the button below to set a new password:</p>
                    <p style="text-align: center; margin: 30px 0;">
                      <a href="%s" style="background-color: #2196F3; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-size: 16px;">Reset Password</a>
                    </p>
                    <p>Or copy and paste this link into your browser:</p>
                    <p style="word-break: break-all; color: #666;">%s</p>
                    <p>This link will expire in 1 hour.</p>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                    <p style="color: #999; font-size: 12px;">If you did not request a password reset, please ignore this email.</p>
                  </div>
                </body>
                </html>
                """.formatted(recipientName, resetUrl, resetUrl);
    }

    @Override
    public String buildOtpCodeTemplate(String recipientName, String otpCode) {
        return """
                <html>
                <body style="font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4;">
                  <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
                    <h2 style="color: #333;">Your Verification Code</h2>
                    <p>Hi %s,</p>
                    <p>Your VegaOps verification code is:</p>
                    <p style="text-align: center; margin: 30px 0;">
                      <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #333; background: #f0f0f0; padding: 15px 30px; border-radius: 8px;">%s</span>
                    </p>
                    <p>This code will expire in 5 minutes.</p>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                    <p style="color: #999; font-size: 12px;">If you did not request this code, please ignore this email.</p>
                  </div>
                </body>
                </html>
                """.formatted(recipientName, otpCode);
    }

    @Override
    public String buildPasswordChangedTemplate(String recipientName) {
        return """
                <html>
                <body style="font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4;">
                  <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
                    <h2 style="color: #333;">Password Changed Successfully</h2>
                    <p>Hi %s,</p>
                    <p>Your VegaOps password has been changed successfully.</p>
                    <p>If you did not make this change, please contact support immediately.</p>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                    <p style="color: #999; font-size: 12px;">This is an automated notification from VegaOps.</p>
                  </div>
                </body>
                </html>
                """.formatted(recipientName);
    }

    @Override
    public String buildAccountApprovedTemplate(String recipientName, String username, String loginUrl) {
        return """
                <html>
                <body style="font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4;">
                  <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; border-top: 4px solid #22c55e;">
                    <h2 style="color: #15803d;">&#10003; Account Approved!</h2>
                    <p>Hi %s,</p>
                    <p>Great news — your VegaOps account has been <strong style="color: #15803d;">approved</strong> by an administrator.</p>
                    <p>Your username: <strong>%s</strong></p>
                    <p>You can now sign in and access the platform:</p>
                    <p style="text-align: center; margin: 30px 0;">
                      <a href="%s" style="background-color: #22c55e; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-size: 16px;">Sign In to VegaOps</a>
                    </p>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                    <p style="color: #999; font-size: 12px;">This is an automated notification from VegaOps. If you believe this was in error, contact your administrator.</p>
                  </div>
                </body>
                </html>
                """.formatted(recipientName, username, loginUrl);
    }

    @Override
    public String buildAccountRejectedTemplate(String recipientName) {
        return """
                <html>
                <body style="font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4;">
                  <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; border-top: 4px solid #ef4444;">
                    <h2 style="color: #b91c1c;">Account Registration Update</h2>
                    <p>Hi %s,</p>
                    <p>We regret to inform you that your VegaOps account registration request has been <strong style="color: #b91c1c;">rejected</strong>.</p>
                    <p>If you believe this is a mistake or need further clarification, please contact your IT administrator or reach out through the support portal.</p>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                    <p style="color: #999; font-size: 12px;">This is an automated notification from VegaOps.</p>
                  </div>
                </body>
                </html>
                """.formatted(recipientName);
    }
}
