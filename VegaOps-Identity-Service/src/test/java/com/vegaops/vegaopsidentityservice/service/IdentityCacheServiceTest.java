package com.vegaops.vegaopsidentityservice.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.data.redis.core.Cursor;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class IdentityCacheServiceTest {
    private StringRedisTemplate redisTemplate;
    private IdentityCacheService cacheService;

    @BeforeEach
    void setUp() {
        redisTemplate = mock(StringRedisTemplate.class);
        cacheService = new IdentityCacheService(redisTemplate, new ObjectMapper());
    }

    @Test
    void getReturnsValueWhenPresent() {
        @SuppressWarnings("unchecked")
        ValueOperations<String, String> valueOps = mock(ValueOperations.class);
        when(redisTemplate.opsForValue()).thenReturn(valueOps);
        when(valueOps.get("k")).thenReturn("[\"a\",\"b\"]");

        Optional<List<String>> value = cacheService.get("k", new TypeReference<>() {});
        assertTrue(value.isPresent());
        assertEquals(2, value.get().size());
    }

    @Test
    void getReturnsEmptyOnMissingOrParseError() {
        @SuppressWarnings("unchecked")
        ValueOperations<String, String> valueOps = mock(ValueOperations.class);
        when(redisTemplate.opsForValue()).thenReturn(valueOps);
        when(valueOps.get("missing")).thenReturn(null);
        assertTrue(cacheService.get("missing", new TypeReference<List<String>>() {}).isEmpty());

        when(valueOps.get("bad")).thenReturn("not-json");
        assertTrue(cacheService.get("bad", new TypeReference<List<String>>() {}).isEmpty());
    }

    @Test
    void putWritesValueAndSwallowsErrors() {
        @SuppressWarnings("unchecked")
        ValueOperations<String, String> valueOps = mock(ValueOperations.class);
        when(redisTemplate.opsForValue()).thenReturn(valueOps);
        cacheService.put("k", List.of("x"), 5, TimeUnit.MINUTES);
        verify(valueOps).set(eq("k"), anyString(), eq(5L), eq(TimeUnit.MINUTES));
    }

    @Test
    void keyBuildersAndTtlAreStable() {
        assertEquals("identity:ad-users", cacheService.adUsersKey());
        assertEquals("identity:companies", cacheService.companiesKey());
        assertEquals("identity:company:1:users", cacheService.companyUsersKey("1"));
        assertEquals("identity:unassigned-users", cacheService.unassignedUsersKey());
        assertEquals(5, cacheService.listTtl());
        assertEquals(3, cacheService.shortTtl());
    }

    @Test
    void evictDeletesPatternKeys() {
        @SuppressWarnings("unchecked")
        Cursor<String> cursor = mock(Cursor.class);
        when(redisTemplate.scan(any(ScanOptions.class))).thenReturn(cursor);
        doAnswer(invocation -> {
            java.util.function.Consumer<String> c = invocation.getArgument(0);
            c.accept("identity:a");
            c.accept("identity:b");
            return null;
        }).when(cursor).forEachRemaining(any());

        cacheService.evict();
        verify(redisTemplate).delete(any(java.util.Collection.class));
    }
}
