package com.vegaops.asset.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.asset.dto.response.AssetResponse;
import com.vegaops.asset.dto.response.AssetStatsResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import org.springframework.data.redis.core.ScanOptions;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.TimeUnit;

/**
 * Redis cache layer for assets.
 * <p>
 * Cache keys:
 *   assets:all           → full list          (TTL 10 min)
 *   assets:stats         → statistics          (TTL 5 min)
 *   assets:id:{uuid}     → single asset        (TTL 15 min)
 *   assets:tag:{tag}     → single asset        (TTL 15 min)
 *   assets:user:{userId}:p{page}:s{size} → user assets page (TTL 8 min)
 *   assets:search:{hash} → search results page (TTL 5 min)
 * <p>
 * Evicted on any write (create / update / delete / assign / sync).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AssetCacheService {

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    private static final String KEY_LIST  = "assets:all";
    private static final String KEY_STATS = "assets:stats";
    private static final String KEY_ID_PREFIX   = "assets:id:";
    private static final String KEY_TAG_PREFIX  = "assets:tag:";
    private static final String KEY_USER_PREFIX = "assets:user:";

    // Cache TTL values (minutes)
    private static final long TTL_LIST_MINUTES    = 10;
    private static final long TTL_STATS_MINUTES   = 5;
    private static final long TTL_SINGLE_MINUTES  = 15;
    private static final long TTL_USER_MINUTES    = 8;

    // ── Full list ─────────────────────────────────────────────────────────────

    public Optional<List<AssetResponse>> getList() {
        return readList(KEY_LIST);
    }

    public void putList(List<AssetResponse> assets) {
        writeJson(KEY_LIST, assets, TTL_LIST_MINUTES, TimeUnit.MINUTES);
        log.debug("[AssetCache] Cached {} assets (TTL {} min)", assets.size(), TTL_LIST_MINUTES);
    }

    // ── Stats ─────────────────────────────────────────────────────────────────

    public Optional<AssetStatsResponse> getStats() {
        return readValue(KEY_STATS, AssetStatsResponse.class);
    }

    public void putStats(AssetStatsResponse stats) {
        writeJson(KEY_STATS, stats, TTL_STATS_MINUTES, TimeUnit.MINUTES);
    }

    // ── Single asset by ID ────────────────────────────────────────────────────

    public Optional<AssetResponse> getById(String id) {
        return readValue(KEY_ID_PREFIX + id, AssetResponse.class);
    }

    public void putById(String id, AssetResponse asset) {
        writeJson(KEY_ID_PREFIX + id, asset, TTL_SINGLE_MINUTES, TimeUnit.MINUTES);
    }

    // ── Single asset by tag ───────────────────────────────────────────────────

    public Optional<AssetResponse> getByTag(String tag) {
        return readValue(KEY_TAG_PREFIX + tag, AssetResponse.class);
    }

    public void putByTag(String tag, AssetResponse asset) {
        writeJson(KEY_TAG_PREFIX + tag, asset, TTL_SINGLE_MINUTES, TimeUnit.MINUTES);
    }

    // ── User assets (paginated) ───────────────────────────────────────────────

    public Optional<List<AssetResponse>> getUserAssets(String userId, int page, int size) {
        String key = KEY_USER_PREFIX + userId + ":p" + page + ":s" + size;
        return readList(key);
    }

    public void putUserAssets(String userId, int page, int size, List<AssetResponse> assets) {
        String key = KEY_USER_PREFIX + userId + ":p" + page + ":s" + size;
        writeJson(key, assets, TTL_USER_MINUTES, TimeUnit.MINUTES);
    }

    // ── Evict ─────────────────────────────────────────────────────────────────

    public void evict() {
        try {
            // Delete well-known keys
            redisTemplate.delete(KEY_LIST);
            redisTemplate.delete(KEY_STATS);

            // Delete all granular asset keys using pattern scan
            deleteByPattern("assets:id:*");
            deleteByPattern("assets:tag:*");
            deleteByPattern("assets:user:*");

            log.debug("[AssetCache] Full cache evicted");
        } catch (Exception e) {
            log.warn("[AssetCache] Evict error: {}", e.getMessage());
        }
    }

    /** Evict only single-asset entries (used after a single asset update). */
    public void evictAsset(String id, String assetTag) {
        try {
            redisTemplate.delete(KEY_ID_PREFIX + id);
            if (assetTag != null) {
                redisTemplate.delete(KEY_TAG_PREFIX + assetTag);
            }
            // Also evict the full list & stats since they include this asset
            redisTemplate.delete(KEY_LIST);
            redisTemplate.delete(KEY_STATS);
            // Evict user-scoped caches (we don't know which user, so clear all)
            deleteByPattern("assets:user:*");
            log.debug("[AssetCache] Evicted asset {} / {}", id, assetTag);
        } catch (Exception e) {
            log.warn("[AssetCache] Asset evict error: {}", e.getMessage());
        }
    }

    // ── Internal helpers ──────────────────────────────────────────────────────

    private <T> void writeJson(String key, T value, long ttl, TimeUnit unit) {
        try {
            redisTemplate.opsForValue().set(key, objectMapper.writeValueAsString(value), ttl, unit);
        } catch (Exception e) {
            log.warn("[AssetCache] Write error for {}: {}", key, e.getMessage());
        }
    }

    private <T> Optional<T> readValue(String key, Class<T> type) {
        try {
            String json = redisTemplate.opsForValue().get(key);
            if (json == null) return Optional.empty();
            return Optional.of(objectMapper.readValue(json, type));
        } catch (Exception e) {
            log.warn("[AssetCache] Read error for {}: {}", key, e.getMessage());
            return Optional.empty();
        }
    }

    private Optional<List<AssetResponse>> readList(String key) {
        try {
            String json = redisTemplate.opsForValue().get(key);
            if (json == null) return Optional.empty();
            return Optional.of(objectMapper.readValue(json, new TypeReference<>() {}));
        } catch (Exception e) {
            log.warn("[AssetCache] List read error for {}: {}", key, e.getMessage());
            return Optional.empty();
        }
    }

    /**
     * Uses SCAN instead of KEYS to avoid blocking Redis on large key spaces.
     */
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
            log.warn("[AssetCache] Pattern delete error for {}: {}", pattern, e.getMessage());
        }
    }
}
