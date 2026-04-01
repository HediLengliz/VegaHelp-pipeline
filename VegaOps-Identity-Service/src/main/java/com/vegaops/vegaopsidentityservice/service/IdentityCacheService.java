package com.vegaops.vegaopsidentityservice.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.TimeUnit;

/**
 * Redis cache layer for identity queries (AD users, companies).
 *
 * Cache keys:
 *   identity:ad-users                    -> merged AD user list   (TTL 5 min)
 *   identity:companies                   -> companies list        (TTL 5 min)
 *   identity:company:{id}:users          -> company users         (TTL 5 min)
 *   identity:unassigned-users            -> unassigned users      (TTL 3 min)
 *
 * Evicted on any identity mutation (user create / update / company change).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class IdentityCacheService {

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    private static final String PREFIX = "identity:";
    private static final long TTL_LIST_MINUTES = 5;
    private static final long TTL_SHORT_MINUTES = 3;

    public <T> Optional<T> get(String key, TypeReference<T> type) {
        try {
            String json = redisTemplate.opsForValue().get(key);
            if (json == null) return Optional.empty();
            return Optional.of(objectMapper.readValue(json, type));
        } catch (Exception e) {
            log.warn("[IdentityCache] Read error for {}: {}", key, e.getMessage());
            return Optional.empty();
        }
    }

    public void put(String key, Object value, long ttl, TimeUnit unit) {
        try {
            redisTemplate.opsForValue().set(key, objectMapper.writeValueAsString(value), ttl, unit);
        } catch (Exception e) {
            log.warn("[IdentityCache] Write error for {}: {}", key, e.getMessage());
        }
    }

    // Key builders
    public String adUsersKey()                 { return PREFIX + "ad-users"; }
    public String companiesKey()               { return PREFIX + "companies"; }
    public String companyUsersKey(String id)   { return PREFIX + "company:" + id + ":users"; }
    public String unassignedUsersKey()         { return PREFIX + "unassigned-users"; }

    public long listTtl()  { return TTL_LIST_MINUTES; }
    public long shortTtl() { return TTL_SHORT_MINUTES; }

    public void evict() {
        try {
            deleteByPattern(PREFIX + "*");
            log.debug("[IdentityCache] Full cache evicted");
        } catch (Exception e) {
            log.warn("[IdentityCache] Evict error: {}", e.getMessage());
        }
    }

    private void deleteByPattern(String pattern) {
        try {
            ScanOptions options = ScanOptions.scanOptions().match(pattern).count(100).build();
            Set<String> keysToDelete = new HashSet<>();
            try (var cursor = redisTemplate.scan(options)) {
                cursor.forEachRemaining(keysToDelete::add);
            }
            if (!keysToDelete.isEmpty()) {
                redisTemplate.delete(keysToDelete);
            }
        } catch (Exception e) {
            log.warn("[IdentityCache] Pattern delete error for {}: {}", pattern, e.getMessage());
        }
    }
}
