package com.vegaops.userservice.service.verification;

import com.vegaops.userservice.domain.VerificationToken;
import com.vegaops.userservice.domain.entity.User;
import com.vegaops.userservice.domain.enums.TokenType;
import com.vegaops.userservice.exception.BadRequestException;
import com.vegaops.userservice.exception.ResourceNotFoundException;
import com.vegaops.userservice.repository.UserRepository;
import com.vegaops.userservice.repository.VerificationTokenRepository;
import com.vegaops.userservice.service.KeycloakService;
import com.vegaops.userservice.service.email.EmailService;
import com.vegaops.userservice.service.token.TokenGeneratorService;
import com.vegaops.userservice.service.validation.PasswordValidator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class PasswordResetServiceImpl implements PasswordResetService {

    private final VerificationTokenRepository verificationTokenRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final TokenGeneratorService tokenGeneratorService;
    private final KeycloakService keycloakService;
    private final PasswordValidator passwordValidator;

    @Value("${app.verification.password-reset-expiry-hours:1}")
    private int passwordResetExpiryHours;

    @Override
    @Transactional
    public void initiatePasswordReset(String email) {
        User user = userRepository.findByEmail(email).orElse(null);

        if (user == null) {
            log.info("Password reset requested for non-existent email: {}", email);
            return; // Silent return to prevent email enumeration
        }

        verificationTokenRepository.deleteByUserIdAndTokenType(user.getId(), TokenType.PASSWORD_RESET);

        String token = tokenGeneratorService.generateSecureToken();
        LocalDateTime expiresAt = LocalDateTime.now().plusHours(passwordResetExpiryHours);

        VerificationToken resetToken = VerificationToken.builder()
                .token(token)
                .userId(user.getId())
                .email(user.getEmail())
                .tokenType(TokenType.PASSWORD_RESET)
                .expiresAt(expiresAt)
                .build();

        verificationTokenRepository.save(resetToken);

        String recipientName = user.getFirstName() != null ? user.getFirstName() : user.getUsername();
        emailService.sendPasswordResetMessage(user.getEmail(), recipientName, token);

        log.info("Password reset token generated for user: {}", user.getUsername());
    }

    @Override
    public boolean isResetTokenValid(String token) {
        return verificationTokenRepository
                .findByTokenAndTokenType(token, TokenType.PASSWORD_RESET)
                .map(VerificationToken::isValid)
                .orElse(false);
    }

    @Override
    @Transactional
    public void resetPasswordWithToken(String token, String newPassword) {
        VerificationToken resetToken = verificationTokenRepository
                .findByTokenAndTokenType(token, TokenType.PASSWORD_RESET)
                .orElseThrow(() -> new BadRequestException("Invalid password reset token"));

        if (resetToken.isExpired()) {
            throw new BadRequestException("Password reset token has expired. Please request a new one.");
        }

        if (resetToken.isUsed()) {
            throw new BadRequestException("This password reset token has already been used");
        }

        passwordValidator.validatePasswordStrength(newPassword);

        User user = userRepository.findById(resetToken.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        keycloakService.resetUserPassword(user.getKeycloakId(), newPassword, false);

        resetToken.setUsedAt(LocalDateTime.now());
        verificationTokenRepository.save(resetToken);

        String recipientName = user.getFirstName() != null ? user.getFirstName() : user.getUsername();
        emailService.sendPasswordChangedNotification(user.getEmail(), recipientName);

        log.info("Password reset successfully for user: {}", user.getUsername());
    }
}
