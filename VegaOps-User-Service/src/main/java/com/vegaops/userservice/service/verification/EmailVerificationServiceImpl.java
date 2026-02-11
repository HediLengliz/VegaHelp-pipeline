package com.vegaops.userservice.service.verification;

import com.vegaops.userservice.domain.entity.User;
import com.vegaops.userservice.domain.VerificationToken;
import com.vegaops.userservice.domain.enums.TokenType;
import com.vegaops.userservice.exception.BadRequestException;
import com.vegaops.userservice.exception.ResourceNotFoundException;
import com.vegaops.userservice.repository.UserRepository;
import com.vegaops.userservice.repository.VerificationTokenRepository;
import com.vegaops.userservice.service.KeycloakService;
import com.vegaops.userservice.service.email.EmailService;
import com.vegaops.userservice.service.token.TokenGeneratorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailVerificationServiceImpl implements EmailVerificationService {

    private final VerificationTokenRepository verificationTokenRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final TokenGeneratorService tokenGeneratorService;
    private final KeycloakService keycloakService;

    @Value("${app.verification.email-expiry-hours:24}")
    private int emailVerificationExpiryHours;

    @Override
    @Transactional
    public void sendVerificationEmail(UUID userId) {
        User userToVerify = findUserByIdOrThrow(userId);

        validateUserEmailNotAlreadyVerified(userToVerify);

        deleteExistingVerificationTokensForUser(userId);

        VerificationToken newVerificationToken = createAndSaveVerificationToken(userToVerify);

        sendVerificationEmailToUser(userToVerify, newVerificationToken.getToken());

        log.info("Email verification sent successfully to user with ID: {}", userId);
    }

    @Override
    @Transactional
    public void sendVerificationEmailByAddress(String emailAddress) {
        User userToVerify = findUserByEmailOrThrow(emailAddress);

        sendVerificationEmail(userToVerify.getId());
    }

    @Override
    @Transactional
    public boolean verifyEmailWithToken(String verificationToken) {
        VerificationToken tokenEntity = findVerificationTokenOrThrow(verificationToken);

        validateTokenIsNotExpired(tokenEntity);
        validateTokenIsNotAlreadyUsed(tokenEntity);

        markTokenAsUsed(tokenEntity);

        User userToVerify = findUserByIdOrThrow(tokenEntity.getUserId());
        markUserEmailAsVerified(userToVerify);

        updateKeycloakEmailVerificationStatus(userToVerify);

        log.info("Email verified successfully for user with ID: {}", userToVerify.getId());
        return true;
    }

    // Find user by ID or throw ResourceNotFoundException
    private User findUserByIdOrThrow(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));
    }

    // Find user by email or throw ResourceNotFoundException
    private User findUserByEmailOrThrow(String emailAddress) {
        return userRepository.findByEmail(emailAddress)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + emailAddress));
    }

    // Find verification token or throw BadRequestException
    private VerificationToken findVerificationTokenOrThrow(String tokenValue) {
        return verificationTokenRepository
                .findByTokenAndTokenType(tokenValue, TokenType.EMAIL_VERIFICATION)
                .orElseThrow(() -> new BadRequestException("Invalid verification token"));
    }

    // Validate that user's email is not already verified
    private void validateUserEmailNotAlreadyVerified(User user) {
        if (Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new BadRequestException("Email address is already verified for user: " + user.getUsername());
        }
    }

    // Validate that token is not expired
    private void validateTokenIsNotExpired(VerificationToken token) {
        if (token.isExpired()) {
            throw new BadRequestException("Verification token has expired. Please request a new verification email.");
        }
    }

    // Validate that token has not already been used
    private void validateTokenIsNotAlreadyUsed(VerificationToken token) {
        if (token.isUsed()) {
            throw new BadRequestException("This verification token has already been used");
        }
    }

    // Delete any existing verification tokens for the user
    private void deleteExistingVerificationTokensForUser(UUID userId) {
        verificationTokenRepository.deleteByUserIdAndTokenType(userId, TokenType.EMAIL_VERIFICATION);
    }

    // Create and save a new verification token for the user
    private VerificationToken createAndSaveVerificationToken(User user) {
        String generatedToken = tokenGeneratorService.generateSecureToken();
        LocalDateTime tokenExpirationTime = LocalDateTime.now().plusHours(emailVerificationExpiryHours);

        VerificationToken verificationToken = VerificationToken.builder()
                .token(generatedToken)
                .userId(user.getId())
                .email(user.getEmail())
                .tokenType(TokenType.EMAIL_VERIFICATION)
                .expiresAt(tokenExpirationTime)
                .build();

        return verificationTokenRepository.save(verificationToken);
    }

    // Send verification email to the user
    private void sendVerificationEmailToUser(User user, String verificationToken) {
        String recipientName = determineRecipientName(user);
        emailService.sendEmailVerificationMessage(user.getEmail(), recipientName, verificationToken);
    }

    // Determine the recipient name for email personalization
    private String determineRecipientName(User user) {
        if (user.getFirstName() != null && !user.getFirstName().isBlank()) {
            return user.getFirstName();
        }
        return user.getUsername();
    }

    // Mark the verification token as used
    private void markTokenAsUsed(VerificationToken token) {
        token.setUsedAt(LocalDateTime.now());
        verificationTokenRepository.save(token);
    }

    // Mark the user's email as verified
    private void markUserEmailAsVerified(User user) {
        user.setEmailVerified(true);
        userRepository.save(user);
    }

    // Update email verification status in Keycloak
    private void updateKeycloakEmailVerificationStatus(User user) {
        if (user.getKeycloakId() != null && !user.getKeycloakId().isBlank()) {
            try {
                keycloakService.verifyUserEmail(user.getKeycloakId());
            } catch (Exception keycloakException) {
                log.warn("Failed to update email verification in Keycloak for user {}: {}",
                        user.getId(), keycloakException.getMessage());
                // Don't throw - local verification succeeded
            }
        }
    }
}
