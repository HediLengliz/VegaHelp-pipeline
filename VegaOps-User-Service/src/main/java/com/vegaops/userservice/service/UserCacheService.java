package com.vegaops.userservice.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.userservice.dto.response.UserDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.TimeUnit;

/**
 * Redis cache layer for user queries.
 *
 * Cache keys:
 *   users:all:p{page}:s{size}          -> paginated list     (TTL 5 min)
 *   users:search:{hash}:p{page}:s{size}-> search results     (TTL 3 min)
 *   users:id:{uuid}                     -> single user        (TTL 10 min)
 *   users:role:{role}:p{page}:s{size}  -> filtered by role   (TTL 5 min)
 *   users:pending:p{page}:s{size}      -> pending approvals  (TTL 3 min)
 *
 * Evicted on any user mutation (create / update / delete / approve).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class UserCacheService {

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    private static final String PREFIX = "users:";
    private static final long TTL_LIST_MINUTES   = 5;
    private static final long TTL_SEARCH_MINUTES = 3;
    private static final long TTL_SINGLE_MINUTES = 10;

    public Optional<String> getRaw(String key) {
        try {
            String json = redisTemplate.opsForValue().get(key);
            return Optional.ofNullable(json);
        } catch (Exception e) {
            log.warn("[UserCache] Read error for {}: {}", key, e.getMessage());
            return Optional.empty();
        }
    }

    public void putRaw(String key, Object value, long ttl, TimeUnit unit) {
        try {
            redisTemplate.opsForValue().set(key, objectMapper.writeValueAsString(value), ttl, unit);
        } catch (Exception e) {
            log.warn("[UserCache] Write error for {}: {}", key, e.getMessage());
        }
    }

    // ── Single user ─────────────────────────────────────────────────────────

    public Optional<UserDto> getById(String id) {
        return getRaw(PREFIX + "id:" + id).flatMap(json -> {
            try { return Optional.of(objectMapper.readValue(json, UserDto.class)); }
            catch (Exception e) { return Optional.empty(); }
        });
    }

    public void putById(String id, UserDto user) {
        putRaw(PREFIX + "id:" + id, user, TTL_SINGLE_MINUTES, TimeUnit.MINUTES);
    }

    // ── List cache keys ─────────────────────────────────────────────────────

    public String allKey(int page, int size)                { return PREFIX + "all:p" + page + ":s" + size; }
    public String searchKey(String q, int page, int size)   { return PREFIX + "search:" + q.hashCode() + ":p" + page + ":s" + size; }
    public String roleKey(String role, int page, int size)  { return PREFIX + "role:" + role + ":p" + page + ":s" + size; }
    public String pendingKey(int page, int size)            { return PREFIX + "pending:p" + page + ":s" + size; }

    // ── Eviction ────────────────────────────────────────────────────────────

    public void evict() {
        try {
            deleteByPattern(PREFIX + "*");
            log.debug("[UserCache] Full cache evicted");
        } catch (Exception e) {
            log.warn("[UserCache] Evict error: {}", e.getMessage());
        }
    }

    public void evictUser(String id) {
        try {
            redisTemplate.delete(PREFIX + "id:" + id);
            deleteByPattern(PREFIX + "all:*");
            deleteByPattern(PREFIX + "search:*");
            deleteByPattern(PREFIX + "role:*");
            deleteByPattern(PREFIX + "pending:*");
            log.debug("[UserCache] Evicted user {}", id);
        } catch (Exception e) {
            log.warn("[UserCache] User evict error: {}", e.getMessage());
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
            log.warn("[UserCache] Pattern delete error for {}: {}", pattern, e.getMessage());
        }
    }
}
