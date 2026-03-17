package com.vegaops.asset.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.asset.dto.response.AssetResponse;
import com.vegaops.asset.dto.response.AssetStatsResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.TimeUnit;

/**
 * Redis cache layer for asset list and stats.
 * TTL: 10 min for full list, 5 min for stats.
 * Evicted on any write (create / update / delete / assign / sync).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AssetCacheService {

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    static final String KEY_LIST  = "assets:all";
    static final String KEY_STATS = "assets:stats";

    // ── Read ──────────────────────────────────────────────────────────────────

    public Optional<List<AssetResponse>> getList() {
        try {
            String json = redisTemplate.opsForValue().get(KEY_LIST);
            if (json == null) return Optional.empty();
            return Optional.of(objectMapper.readValue(json, new TypeReference<>() {}));
        } catch (Exception e) {
            log.warn("[AssetCache] List read error: {}", e.getMessage());
            return Optional.empty();
        }
    }

    public Optional<AssetStatsResponse> getStats() {
        try {
            String json = redisTemplate.opsForValue().get(KEY_STATS);
            if (json == null) return Optional.empty();
            return Optional.of(objectMapper.readValue(json, AssetStatsResponse.class));
        } catch (Exception e) {
            log.warn("[AssetCache] Stats read error: {}", e.getMessage());
            return Optional.empty();
        }
    }

    // ── Write ─────────────────────────────────────────────────────────────────

    public void putList(List<AssetResponse> assets) {
        try {
            redisTemplate.opsForValue().set(KEY_LIST, objectMapper.writeValueAsString(assets), 10, TimeUnit.MINUTES);
            log.debug("[AssetCache] Cached {} assets (TTL 10 min)", assets.size());
        } catch (Exception e) {
            log.warn("[AssetCache] List write error: {}", e.getMessage());
        }
    }

    public void putStats(AssetStatsResponse stats) {
        try {
            redisTemplate.opsForValue().set(KEY_STATS, objectMapper.writeValueAsString(stats), 5, TimeUnit.MINUTES);
        } catch (Exception e) {
            log.warn("[AssetCache] Stats write error: {}", e.getMessage());
        }
    }

    // ── Evict ─────────────────────────────────────────────────────────────────

    public void evict() {
        redisTemplate.delete(KEY_LIST);
        redisTemplate.delete(KEY_STATS);
        log.debug("[AssetCache] Cache evicted");
    }
}
