package com.vegaops.ticketservice.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.ticketservice.dto.response.TicketResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.TimeUnit;

/**
 * Redis cache layer for tickets.
 *
 * Cache keys:
 *   tickets:all                         -> full list          (TTL 5 min)
 *   tickets:stats                       -> statistics          (TTL 3 min)
 *   tickets:id:{uuid}                   -> single ticket       (TTL 10 min)
 *   tickets:number:{ticketNumber}       -> single ticket       (TTL 10 min)
 *   tickets:search:{hash}              -> search results page  (TTL 3 min)
 *   tickets:status:{status}:p{page}    -> filtered by status   (TTL 5 min)
 *   tickets:assignee:{id}:p{page}      -> filtered by assignee (TTL 5 min)
 *   tickets:requester:{id}:p{page}     -> filtered by requester(TTL 5 min)
 *
 * Evicted on any write (create / update / delete / sync).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class TicketCacheService {

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    private static final String PREFIX = "tickets:";
    private static final long TTL_LIST_MINUTES   = 5;
    private static final long TTL_STATS_MINUTES  = 3;
    private static final long TTL_SINGLE_MINUTES = 10;
    private static final long TTL_SEARCH_MINUTES = 3;

    // ── Full list ───────────────────────────────────────────────────────────

    public Optional<List<TicketResponse>> getList() {
        return readList(PREFIX + "all");
    }

    public void putList(List<TicketResponse> tickets) {
        writeJson(PREFIX + "all", tickets, TTL_LIST_MINUTES, TimeUnit.MINUTES);
        log.debug("[TicketCache] Cached {} tickets (TTL {} min)", tickets.size(), TTL_LIST_MINUTES);
    }

    // ── Stats ───────────────────────────────────────────────────────────────

    public Optional<Map<String, Object>> getStats() {
        return readValue(PREFIX + "stats", new TypeReference<>() {});
    }

    public void putStats(Map<String, Object> stats) {
        writeJson(PREFIX + "stats", stats, TTL_STATS_MINUTES, TimeUnit.MINUTES);
    }

    // ── Single ticket ───────────────────────────────────────────────────────

    public Optional<TicketResponse> getById(String id) {
        return readValue(PREFIX + "id:" + id, new TypeReference<>() {});
    }

    public void putById(String id, TicketResponse ticket) {
        writeJson(PREFIX + "id:" + id, ticket, TTL_SINGLE_MINUTES, TimeUnit.MINUTES);
    }

    public Optional<TicketResponse> getByNumber(String ticketNumber) {
        return readValue(PREFIX + "number:" + ticketNumber, new TypeReference<>() {});
    }

    public void putByNumber(String ticketNumber, TicketResponse ticket) {
        writeJson(PREFIX + "number:" + ticketNumber, ticket, TTL_SINGLE_MINUTES, TimeUnit.MINUTES);
    }

    // ── Search results ──────────────────────────────────────────────────────

    public Optional<List<TicketResponse>> getSearch(String query, int page, int size) {
        String key = PREFIX + "search:" + query.hashCode() + ":p" + page + ":s" + size;
        return readList(key);
    }

    public void putSearch(String query, int page, int size, List<TicketResponse> results) {
        String key = PREFIX + "search:" + query.hashCode() + ":p" + page + ":s" + size;
        writeJson(key, results, TTL_SEARCH_MINUTES, TimeUnit.MINUTES);
    }

    // ── Eviction ────────────────────────────────────────────────────────────

    /** Evict ALL ticket caches. Called on any ticket mutation. */
    public void evict() {
        try {
            deleteByPattern(PREFIX + "*");
            log.debug("[TicketCache] Full cache evicted");
        } catch (Exception e) {
            log.warn("[TicketCache] Evict error: {}", e.getMessage());
        }
    }

    /** Evict a single ticket and related caches. */
    public void evictTicket(String id, String ticketNumber) {
        try {
            redisTemplate.delete(PREFIX + "id:" + id);
            if (ticketNumber != null) {
                redisTemplate.delete(PREFIX + "number:" + ticketNumber);
            }
            // Also evict list, stats, and search caches since they include this ticket
            redisTemplate.delete(PREFIX + "all");
            redisTemplate.delete(PREFIX + "stats");
            deleteByPattern(PREFIX + "search:*");
            deleteByPattern(PREFIX + "status:*");
            deleteByPattern(PREFIX + "assignee:*");
            deleteByPattern(PREFIX + "requester:*");
            log.debug("[TicketCache] Evicted ticket {} / {}", id, ticketNumber);
        } catch (Exception e) {
            log.warn("[TicketCache] Ticket evict error: {}", e.getMessage());
        }
    }

    // ── Internal helpers ────────────────────────────────────────────────────

    private <T> void writeJson(String key, T value, long ttl, TimeUnit unit) {
        try {
            redisTemplate.opsForValue().set(key, objectMapper.writeValueAsString(value), ttl, unit);
        } catch (Exception e) {
            log.warn("[TicketCache] Write error for {}: {}", key, e.getMessage());
        }
    }

    private <T> Optional<T> readValue(String key, TypeReference<T> type) {
        try {
            String json = redisTemplate.opsForValue().get(key);
            if (json == null) return Optional.empty();
            return Optional.of(objectMapper.readValue(json, type));
        } catch (Exception e) {
            log.warn("[TicketCache] Read error for {}: {}", key, e.getMessage());
            return Optional.empty();
        }
    }

    private Optional<List<TicketResponse>> readList(String key) {
        try {
            String json = redisTemplate.opsForValue().get(key);
            if (json == null) return Optional.empty();
            return Optional.of(objectMapper.readValue(json, new TypeReference<>() {}));
        } catch (Exception e) {
            log.warn("[TicketCache] List read error for {}: {}", key, e.getMessage());
            return Optional.empty();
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
            log.warn("[TicketCache] Pattern delete error for {}: {}", pattern, e.getMessage());
        }
    }
}
