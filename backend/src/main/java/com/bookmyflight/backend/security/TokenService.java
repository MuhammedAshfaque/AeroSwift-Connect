package com.bookmyflight.backend.security;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Optional;

@Service
public class TokenService {

    private static final Logger log = LoggerFactory.getLogger(TokenService.class);
    private static final String HMAC_ALGORITHM = "HmacSHA256";

    @Value("${app.auth.secret:}")
    private String configuredSecret;

    @Value("${app.auth.expiration-ms:86400000}")
    private long expirationMs;

    private SecretKeySpec signingKey;

    @PostConstruct
    void init() {
        byte[] rawKey;
        if (configuredSecret == null || configuredSecret.isBlank()) {
            rawKey = new byte[32];
            new SecureRandom().nextBytes(rawKey);
            log.warn("app.auth.secret is not configured; generated an ephemeral signing key for this process.");
        } else {
            rawKey = sha256(configuredSecret.getBytes(StandardCharsets.UTF_8));
        }
        this.signingKey = new SecretKeySpec(rawKey, HMAC_ALGORITHM);
    }

    public String generateToken(String email, String role) {
        long expiresAt = System.currentTimeMillis() + expirationMs;
        String encodedEmail = encodeUrl(email);
        String encodedRole = encodeUrl(role);
        String payload = encodedEmail + "." + encodedRole + "." + expiresAt;
        String signature = sign(payload);
        return payload + "." + signature;
    }

    public Optional<TokenClaims> validateToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        String[] parts = token.split("\\.");
        if (parts.length != 4) {
            return Optional.empty();
        }
        try {
            String payload = parts[0] + "." + parts[1] + "." + parts[2];
            byte[] expectedSig = Base64.getUrlDecoder().decode(sign(payload));
            byte[] actualSig = Base64.getUrlDecoder().decode(parts[3]);
            if (!MessageDigest.isEqual(expectedSig, actualSig)) {
                return Optional.empty();
            }

            long expiresAt = Long.parseLong(parts[2]);
            if (expiresAt <= System.currentTimeMillis()) {
                return Optional.empty();
            }

            String email = decodeUrl(parts[0]);
            String role = decodeUrl(parts[1]);
            if (email.isBlank() || role.isBlank()) {
                return Optional.empty();
            }
            return Optional.of(new TokenClaims(email, role));
        } catch (IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    private String sign(String payload) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(signingKey);
            byte[] sigBytes = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(sigBytes);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to sign authentication token", ex);
        }
    }

    private static byte[] sha256(byte[] input) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(input);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 not available", ex);
        }
    }

    private static String encodeUrl(String value) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }

    private static String decodeUrl(String value) {
        return new String(Base64.getUrlDecoder().decode(value), StandardCharsets.UTF_8);
    }

    public record TokenClaims(String email, String role) {
    }
}
