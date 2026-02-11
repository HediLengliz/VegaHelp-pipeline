package com.vegaops.userservice.service.encryption;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

// Service for encrypting and decrypting sensitive data. Uses AES-256-GCM for authenticated encryption.
@Service
@Slf4j
public class EncryptionService {

    private static final String ALGORITHM = "AES";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int GCM_IV_LENGTH = 12;
    private static final int GCM_TAG_LENGTH = 128;

    @Value("${app.encryption.key:#{null}}")
    private String encryptionKey;

    @Value("${app.encryption.salt:vegaops-default-salt-change-in-production}")
    private String salt;

    private SecretKey secretKey;

    @PostConstruct
    public void init() {
        try {
            // Derive a key from the configured key and salt
            String keyString = encryptionKey != null ? encryptionKey : generateFallbackKey();
            byte[] keyBytes = deriveKey(keyString, salt);
            this.secretKey = new SecretKeySpec(keyBytes, ALGORITHM);
            log.info("Encryption service initialized successfully");
        } catch (Exception e) {
            log.error("Failed to initialize encryption service", e);
            throw new RuntimeException("Encryption service initialization failed", e);
        }
    }

    // Generate a fallback key for development (should not be used in production)
    private String generateFallbackKey() {
        log.warn("No encryption key configured. Using fallback key - NOT FOR PRODUCTION!");
        return "vegaops-fallback-key-change-in-production-environment-immediately";
    }

    // Derive a 256-bit key from the provided key string and salt using SHA-256
    private byte[] deriveKey(String key, String salt) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        digest.update(salt.getBytes(StandardCharsets.UTF_8));
        byte[] derived = digest.digest(key.getBytes(StandardCharsets.UTF_8));
        // Return first 32 bytes (256 bits) for AES-256
        return java.util.Arrays.copyOf(derived, 32);
    }

    // Encrypt a plaintext string
    public String encrypt(String plaintext) {
        if (plaintext == null) {
            return null;
        }

        try {
            byte[] iv = new byte[GCM_IV_LENGTH];
            new SecureRandom().nextBytes(iv);

            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            GCMParameterSpec parameterSpec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
            cipher.init(Cipher.ENCRYPT_MODE, secretKey, parameterSpec);

            byte[] encryptedData = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));

            // Combine IV + encrypted data
            ByteBuffer byteBuffer = ByteBuffer.allocate(iv.length + encryptedData.length);
            byteBuffer.put(iv);
            byteBuffer.put(encryptedData);

            return Base64.getEncoder().encodeToString(byteBuffer.array());
        } catch (Exception e) {
            log.error("Encryption failed", e);
            throw new EncryptionException("Failed to encrypt data", e);
        }
    }

    // Decrypt an encrypted string
    public String decrypt(String encryptedText) {
        if (encryptedText == null) {
            return null;
        }

        try {
            byte[] decoded = Base64.getDecoder().decode(encryptedText);

            ByteBuffer byteBuffer = ByteBuffer.wrap(decoded);
            byte[] iv = new byte[GCM_IV_LENGTH];
            byteBuffer.get(iv);
            byte[] encryptedData = new byte[byteBuffer.remaining()];
            byteBuffer.get(encryptedData);

            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            GCMParameterSpec parameterSpec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
            cipher.init(Cipher.DECRYPT_MODE, secretKey, parameterSpec);

            byte[] decryptedData = cipher.doFinal(encryptedData);
            return new String(decryptedData, StandardCharsets.UTF_8);
        } catch (Exception e) {
            log.error("Decryption failed", e);
            throw new EncryptionException("Failed to decrypt data", e);
        }
    }

    // Encrypt multiple values, returning them in the same order
    public String[] encryptMultiple(String... plaintexts) {
        String[] encrypted = new String[plaintexts.length];
        for (int i = 0; i < plaintexts.length; i++) {
            encrypted[i] = encrypt(plaintexts[i]);
        }
        return encrypted;
    }

    // Decrypt multiple values, returning them in the same order
    public String[] decryptMultiple(String... encryptedTexts) {
        String[] decrypted = new String[encryptedTexts.length];
        for (int i = 0; i < encryptedTexts.length; i++) {
            decrypted[i] = decrypt(encryptedTexts[i]);
        }
        return decrypted;
    }

    // Custom exception for encryption errors
    public static class EncryptionException extends RuntimeException {
        public EncryptionException(String message, Throwable cause) {
            super(message, cause);
        }
    }
}
