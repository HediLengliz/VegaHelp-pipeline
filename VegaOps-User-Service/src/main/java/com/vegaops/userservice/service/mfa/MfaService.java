package com.vegaops.userservice.service.mfa;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.vegaops.userservice.domain.entity.User;
import com.vegaops.userservice.repository.UserRepository;
import com.vegaops.userservice.service.encryption.EncryptionService;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.codec.binary.Base32;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.*;

// Service for Multi-Factor Authentication using TOTP (Time-based One-Time Password). Compatible with Microsoft Authenti...
@Service
@RequiredArgsConstructor
@Slf4j
public class MfaService {

    private final UserRepository userRepository;
    private final EncryptionService encryptionService;

    @Value("${app.mfa.issuer:VegaOps}")
    private String issuer;

    @Value("${app.mfa.code-digits:6}")
    private int codeDigits;

    @Value("${app.mfa.time-step:30}")
    private int timeStep;

    private static final int SECRET_LENGTH = 32;
    private static final int NUM_BACKUP_CODES = 10;
    private static final int BACKUP_CODE_LENGTH = 8;
    private static final String HMAC_ALGORITHM = "HmacSHA1";

    private final Base32 base32 = new Base32();
    private final SecureRandom secureRandom = new SecureRandom();

    // Generate a new MFA setup for a user. Creates a secret key and returns setup information including QR code.
    @Transactional
    public MfaSetupResponse generateSetup(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Generate a cryptographically secure random secret
        byte[] buffer = new byte[SECRET_LENGTH];
        secureRandom.nextBytes(buffer);
        String secret = base32.encodeToString(buffer);

        // Encrypt and store the secret temporarily (MFA not enabled until verified)
        String encryptedSecret = encryptionService.encrypt(secret);
        user.setMfaSecret(encryptedSecret);
        user.setMfaEnabled(false); // Not enabled until verified
        userRepository.save(user);

        // Generate QR code URI compatible with Microsoft/Google Authenticator
        String qrUri = generateQrCodeUri(user.getEmail(), secret);

        // Generate QR code image
        String qrCodeBase64 = generateQrCodeImage(qrUri);

        log.info("MFA setup generated for user: {}", userId);

        return MfaSetupResponse.builder()
                .secret(secret) // Plain secret for manual entry
                .qrCodeUri(qrUri)
                .qrCodeImage(qrCodeBase64)
                .manualEntryKey(formatSecretForManualEntry(secret))
                .build();
    }

    // Verify a TOTP code and enable MFA for the user.
    @Transactional
    public MfaVerificationResult verifyAndEnable(UUID userId, String code) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.getMfaSecret() == null) {
            return MfaVerificationResult.builder()
                    .success(false)
                    .message("MFA setup not initiated. Please generate setup first.")
                    .build();
        }

        String secret = encryptionService.decrypt(user.getMfaSecret());

        if (!verifyCode(secret, code)) {
            log.warn("MFA verification failed for user: {}", userId);
            return MfaVerificationResult.builder()
                    .success(false)
                    .message("Invalid verification code. Please try again.")
                    .build();
        }

        // Generate backup codes
        List<String> backupCodes = generateBackupCodes();
        String encryptedBackupCodes = encryptionService.encrypt(String.join(",", backupCodes));

        // Enable MFA
        user.setMfaEnabled(true);
        user.setMfaBackupCodes(encryptedBackupCodes);
        user.setMfaVerifiedAt(java.time.LocalDateTime.now());
        userRepository.save(user);

        log.info("MFA enabled successfully for user: {}", userId);

        return MfaVerificationResult.builder()
                .success(true)
                .message("MFA enabled successfully")
                .backupCodes(backupCodes)
                .build();
    }

    // Verify a TOTP code during login.
    public boolean verifyLoginCode(UUID userId, String code) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!Boolean.TRUE.equals(user.getMfaEnabled()) || user.getMfaSecret() == null) {
            return true; // MFA not enabled, consider as verified
        }

        // Check if it's a backup code
        if (isBackupCode(user, code)) {
            return true;
        }

        String secret = encryptionService.decrypt(user.getMfaSecret());
        return verifyCode(secret, code);
    }

    // Verify TOTP code for login and consume backup code if used.
    @Transactional
    public MfaLoginVerificationResult verifyLoginCodeWithBackup(UUID userId, String code) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!Boolean.TRUE.equals(user.getMfaEnabled()) || user.getMfaSecret() == null) {
            return MfaLoginVerificationResult.builder()
                    .valid(true)
                    .backupCodeUsed(false)
                    .build();
        }

        // Check if it's a backup code
        if (isBackupCode(user, code)) {
            boolean consumed = consumeBackupCode(user, code);
            if (consumed) {
                int remainingCodes = countRemainingBackupCodes(user);
                return MfaLoginVerificationResult.builder()
                        .valid(true)
                        .backupCodeUsed(true)
                        .remainingBackupCodes(remainingCodes)
                        .message("Backup code used. You have " + remainingCodes + " codes remaining.")
                        .build();
            }
        }

        // Verify TOTP code
        String secret = encryptionService.decrypt(user.getMfaSecret());
        boolean valid = verifyCode(secret, code);

        return MfaLoginVerificationResult.builder()
                .valid(valid)
                .backupCodeUsed(false)
                .message(valid ? "Code verified" : "Invalid code")
                .build();
    }

    // Disable MFA for a user.
    @Transactional
    public boolean disableMfa(UUID userId, String password) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Note: In a real implementation, you'd verify the password here
        // against Keycloak or your authentication provider

        if (!Boolean.TRUE.equals(user.getMfaEnabled())) {
            return false;
        }

        user.setMfaEnabled(false);
        user.setMfaSecret(null);
        user.setMfaBackupCodes(null);
        user.setMfaVerifiedAt(null);
        userRepository.save(user);

        log.info("MFA disabled for user: {}", userId);
        return true;
    }

    // Regenerate backup codes for a user.
    @Transactional
    public List<String> regenerateBackupCodes(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!Boolean.TRUE.equals(user.getMfaEnabled())) {
            throw new RuntimeException("MFA is not enabled");
        }

        List<String> backupCodes = generateBackupCodes();
        String encryptedBackupCodes = encryptionService.encrypt(String.join(",", backupCodes));
        user.setMfaBackupCodes(encryptedBackupCodes);
        userRepository.save(user);

        log.info("Backup codes regenerated for user: {}", userId);
        return backupCodes;
    }

    // Get MFA status for a user.
    public MfaStatusResponse getMfaStatus(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        int remainingBackupCodes = 0;
        if (user.getMfaBackupCodes() != null) {
            remainingBackupCodes = countRemainingBackupCodes(user);
        }

        return MfaStatusResponse.builder()
                .enabled(Boolean.TRUE.equals(user.getMfaEnabled()))
                .verifiedAt(user.getMfaVerifiedAt())
                .remainingBackupCodes(remainingBackupCodes)
                .build();
    }

    // Check if MFA is enabled for a user.
    public boolean isMfaEnabled(UUID userId) {
        return userRepository.findById(userId)
                .map(user -> Boolean.TRUE.equals(user.getMfaEnabled()))
                .orElse(false);
    }

    // Check if user has MFA setup in progress (secret generated but not verified).
    public boolean isMfaSetupInProgress(UUID userId) {
        return userRepository.findById(userId)
                .map(user -> user.getMfaSecret() != null && !Boolean.TRUE.equals(user.getMfaEnabled()))
                .orElse(false);
    }

    // ============== Keycloak ID based methods ==============

    private User findByKeycloakId(String keycloakId) {
        return userRepository.findByKeycloakId(keycloakId)
                .orElseThrow(() -> new RuntimeException("User not found for keycloak ID: " + keycloakId));
    }

    public MfaStatusResponse getMfaStatusByKeycloakId(String keycloakId) {
        User user = findByKeycloakId(keycloakId);
        return getMfaStatus(user.getId());
    }

    @Transactional
    public MfaSetupResponse generateSetupByKeycloakId(String keycloakId) {
        User user = findByKeycloakId(keycloakId);
        return generateSetup(user.getId());
    }

    @Transactional
    public MfaVerificationResult verifyAndEnableByKeycloakId(String keycloakId, String code) {
        User user = findByKeycloakId(keycloakId);
        return verifyAndEnable(user.getId(), code);
    }

    @Transactional
    public boolean disableMfaByKeycloakId(String keycloakId, String password) {
        User user = findByKeycloakId(keycloakId);
        return disableMfa(user.getId(), password);
    }

    @Transactional
    public List<String> regenerateBackupCodesByKeycloakId(String keycloakId) {
        User user = findByKeycloakId(keycloakId);
        return regenerateBackupCodes(user.getId());
    }

    // ============== Private Helper Methods ==============

    private String generateQrCodeUri(String email, String secret) {
        // otpauth://totp/{issuer}:{account}?secret={secret}&issuer={issuer}&algorithm=SHA1&digits=6&period=30
        String encodedIssuer = urlEncode(issuer);
        String encodedEmail = urlEncode(email);
        return String.format(
                "otpauth://totp/%s:%s?secret=%s&issuer=%s&algorithm=SHA1&digits=%d&period=%d",
                encodedIssuer, encodedEmail, secret, encodedIssuer, codeDigits, timeStep
        );
    }

    private String urlEncode(String value) {
        return value.replace(" ", "%20")
                .replace("@", "%40")
                .replace(":", "%3A")
                .replace("/", "%2F");
    }

    private String generateQrCodeImage(String content) {
        try {
            QRCodeWriter qrCodeWriter = new QRCodeWriter();
            BitMatrix bitMatrix = qrCodeWriter.encode(content, BarcodeFormat.QR_CODE, 200, 200);

            ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(bitMatrix, "PNG", outputStream);
            byte[] pngData = outputStream.toByteArray();

            return "data:image/png;base64," + Base64.getEncoder().encodeToString(pngData);
        } catch (Exception e) {
            log.error("Failed to generate QR code", e);
            throw new RuntimeException("Failed to generate QR code", e);
        }
    }

    private String formatSecretForManualEntry(String secret) {
        // Format as groups of 4 characters for easier manual entry
        StringBuilder formatted = new StringBuilder();
        for (int i = 0; i < secret.length(); i += 4) {
            if (i > 0) formatted.append(" ");
            formatted.append(secret, i, Math.min(i + 4, secret.length()));
        }
        return formatted.toString();
    }

    private boolean verifyCode(String secret, String code) {
        if (code == null || code.length() != codeDigits) {
            return false;
        }

        try {
            long currentTime = Instant.now().getEpochSecond();
            long timeIndex = currentTime / timeStep;

            // Check current, previous, and next time windows for clock skew
            for (int i = -1; i <= 1; i++) {
                String expectedCode = generateTotp(secret, timeIndex + i);
                if (constantTimeEquals(expectedCode, code)) {
                    return true;
                }
            }
            return false;
        } catch (Exception e) {
            log.error("TOTP verification failed", e);
            return false;
        }
    }

    private String generateTotp(String secret, long timeIndex) {
        try {
            byte[] key = base32.decode(secret);
            byte[] data = ByteBuffer.allocate(8).putLong(timeIndex).array();

            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(key, HMAC_ALGORITHM));
            byte[] hash = mac.doFinal(data);

            int offset = hash[hash.length - 1] & 0xF;
            int binary = ((hash[offset] & 0x7F) << 24) |
                    ((hash[offset + 1] & 0xFF) << 16) |
                    ((hash[offset + 2] & 0xFF) << 8) |
                    (hash[offset + 3] & 0xFF);

            int otp = binary % (int) Math.pow(10, codeDigits);
            return String.format("%0" + codeDigits + "d", otp);
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate TOTP", e);
        }
    }

    private boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        byte[] aBytes = a.getBytes();
        byte[] bBytes = b.getBytes();

        int result = 0;
        int minLength = Math.min(aBytes.length, bBytes.length);
        for (int i = 0; i < minLength; i++) {
            result |= aBytes[i] ^ bBytes[i];
        }
        result |= aBytes.length ^ bBytes.length;
        return result == 0;
    }

    private List<String> generateBackupCodes() {
        Set<String> codes = new HashSet<>();
        while (codes.size() < NUM_BACKUP_CODES) {
            StringBuilder code = new StringBuilder();
            for (int i = 0; i < BACKUP_CODE_LENGTH; i++) {
                code.append(secureRandom.nextInt(10));
            }
            codes.add(code.toString());
        }
        return new ArrayList<>(codes);
    }

    private boolean isBackupCode(User user, String code) {
        if (user.getMfaBackupCodes() == null || code == null) {
            return false;
        }

        String decryptedCodes = encryptionService.decrypt(user.getMfaBackupCodes());
        if (decryptedCodes == null || decryptedCodes.isEmpty()) {
            return false;
        }

        String[] codes = decryptedCodes.split(",");
        for (String backupCode : codes) {
            if (constantTimeEquals(backupCode.trim(), code)) {
                return true;
            }
        }
        return false;
    }

    private boolean consumeBackupCode(User user, String code) {
        if (user.getMfaBackupCodes() == null) {
            return false;
        }

        String decryptedCodes = encryptionService.decrypt(user.getMfaBackupCodes());
        if (decryptedCodes == null || decryptedCodes.isEmpty()) {
            return false;
        }

        List<String> codes = new ArrayList<>(Arrays.asList(decryptedCodes.split(",")));
        boolean removed = codes.removeIf(backupCode -> constantTimeEquals(backupCode.trim(), code));

        if (removed) {
            String updatedCodes = String.join(",", codes);
            user.setMfaBackupCodes(encryptionService.encrypt(updatedCodes));
            userRepository.save(user);
            log.info("Backup code consumed for user: {}", user.getId());
        }

        return removed;
    }

    private int countRemainingBackupCodes(User user) {
        if (user.getMfaBackupCodes() == null) {
            return 0;
        }

        String decryptedCodes = encryptionService.decrypt(user.getMfaBackupCodes());
        if (decryptedCodes == null || decryptedCodes.isEmpty()) {
            return 0;
        }

        return decryptedCodes.split(",").length;
    }

    // ============== DTO Classes ==============

    @Builder
    @Data
    public static class MfaSetupResponse {
        private String secret;
        private String qrCodeUri;
        private String qrCodeImage;
        private String manualEntryKey;
    }

    @Builder
    @Data
    public static class MfaVerificationResult {
        private boolean success;
        private String message;
        private List<String> backupCodes;
    }

    @Builder
    @Data
    public static class MfaLoginVerificationResult {
        private boolean valid;
        private boolean backupCodeUsed;
        private int remainingBackupCodes;
        private String message;
    }

    @Builder
    @Data
    public static class MfaStatusResponse {
        private boolean enabled;
        private java.time.LocalDateTime verifiedAt;
        private int remainingBackupCodes;
    }
}
