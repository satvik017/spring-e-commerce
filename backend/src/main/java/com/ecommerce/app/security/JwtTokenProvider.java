package com.ecommerce.app.security;

import com.ecommerce.app.enums.UserRole;
import com.ecommerce.app.exception.UnauthorizedException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Issues and verifies HMAC-SHA256 signed JWT access and refresh tokens.
 */
@Component
public class JwtTokenProvider {

    private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();

    private final ObjectMapper objectMapper;
    private final byte[] secretBytes;
    private final long accessExpirationSeconds;
    private final long refreshExpirationSeconds;

    public JwtTokenProvider(
            ObjectMapper objectMapper,
            @Value("${app.jwt.secret:ShopEaseSuperSecureJwtSigningKey2026ChangeInProd!}") String secret,
            @Value("${app.jwt.access-expiration-seconds:3600}") long accessExpirationSeconds,
            @Value("${app.jwt.refresh-expiration-seconds:604800}") long refreshExpirationSeconds) {
        this.objectMapper = objectMapper;
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.accessExpirationSeconds = accessExpirationSeconds;
        this.refreshExpirationSeconds = refreshExpirationSeconds;
    }

    public String generateAccessToken(Long userId, UserRole role) {
        return buildToken(userId, role, "ACCESS", accessExpirationSeconds);
    }

    public String generateRefreshToken(Long userId, UserRole role) {
        return buildToken(userId, role, "REFRESH", refreshExpirationSeconds);
    }

    public long getAccessExpirationSeconds() {
        return accessExpirationSeconds;
    }

    public TokenClaims parseAndValidate(String token, String expectedType) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) {
                throw new UnauthorizedException("Invalid authentication token");
            }

            String signingInput = parts[0] + "." + parts[1];
            byte[] expectedSig = hmacSha256(signingInput);
            byte[] actualSig = URL_DECODER.decode(parts[2]);

            if (!MessageDigest.isEqual(expectedSig, actualSig)) {
                throw new UnauthorizedException("Invalid token signature");
            }

            String payloadJson = new String(URL_DECODER.decode(parts[1]), StandardCharsets.UTF_8);
            Map<String, Object> claims = objectMapper.readValue(payloadJson, new TypeReference<>() {});

            long exp = ((Number) claims.get("exp")).longValue();
            if (Instant.now().getEpochSecond() >= exp) {
                throw new UnauthorizedException("Authentication token has expired");
            }

            String tokenType = String.valueOf(claims.get("type"));
            if (expectedType != null && !expectedType.equals(tokenType)) {
                throw new UnauthorizedException("Invalid token type");
            }

            Long userId = Long.valueOf(String.valueOf(claims.get("sub")));
            UserRole role = UserRole.valueOf(String.valueOf(claims.get("role")));
            return new TokenClaims(userId, role, tokenType);
        } catch (UnauthorizedException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new UnauthorizedException("Invalid or malformed authentication token");
        }
    }

    private String buildToken(Long userId, UserRole role, String type, long ttlSeconds) {
        try {
            long now = Instant.now().getEpochSecond();
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("sub", String.valueOf(userId));
            payload.put("role", role.name());
            payload.put("type", type);
            payload.put("iat", now);
            payload.put("exp", now + ttlSeconds);

            String encodedHeader = URL_ENCODER.encodeToString(HEADER_JSON.getBytes(StandardCharsets.UTF_8));
            String encodedPayload = URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(payload));
            String signingInput = encodedHeader + "." + encodedPayload;
            String signature = URL_ENCODER.encodeToString(hmacSha256(signingInput));
            return signingInput + "." + signature;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate JWT token", ex);
        }
    }

    private byte[] hmacSha256(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
        return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
    }

    public record TokenClaims(Long userId, UserRole role, String type) {
    }
}
