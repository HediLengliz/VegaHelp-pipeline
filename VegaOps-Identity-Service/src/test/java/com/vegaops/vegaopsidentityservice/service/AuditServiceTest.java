package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.AuditLog;
import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.repository.AuditLogRepository;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class AuditServiceTest {
    private AuditLogRepository auditLogRepository;
    private UserRepository userRepository;
    private AuditService service;

    @BeforeEach
    void setUp() {
        auditLogRepository = mock(AuditLogRepository.class);
        userRepository = mock(UserRepository.class);
        service = new AuditService(auditLogRepository, userRepository);
    }

    @Test
    void getAuditLogsByUserReturnsMergedSortedDistinctLogs() {
        User user = new User();
        user.setAdObjectId("ad-1");
        user.setUsername("john");
        when(userRepository.findByUsername("john")).thenReturn(Optional.of(user));

        AuditLog oldLog = AuditLog.builder().id(java.util.UUID.randomUUID()).timestamp(LocalDateTime.now().minusHours(2)).build();
        AuditLog newLog = AuditLog.builder().id(java.util.UUID.randomUUID()).timestamp(LocalDateTime.now()).build();
        when(auditLogRepository.findByTargetUserId("ad-1")).thenReturn(List.of(oldLog, newLog));
        when(auditLogRepository.findByTargetUsername("john")).thenReturn(List.of(newLog));

        List<AuditLog> logs = service.getAuditLogsByUser("john");
        assertEquals(2, logs.size());
        assertEquals(newLog.getId(), logs.get(0).getId());
    }

    @Test
    void getAuditLogsByUserReturnsEmptyWhenNoUser() {
        when(userRepository.findByUsername("missing")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("missing")).thenReturn(Optional.empty());
        when(userRepository.findByUserPrincipalName("missing")).thenReturn(Optional.empty());
        assertEquals(0, service.getAuditLogsByUser("missing").size());
    }

    @Test
    void logActionOverloadsSaveAuditEntry() {
        AuditLog saved = AuditLog.builder().id(java.util.UUID.randomUUID()).build();
        when(auditLogRepository.save(any(AuditLog.class))).thenReturn(saved);

        AuditLog one = service.logAction(AuditAction.AD_UNLOCK, "id", "user", "admin", "Admin", "127.0.0.1", true, null, "ok");
        AuditLog two = service.logAction(AuditAction.PASSWORD_RESET, "id", "user", "admin", "Admin", "127.0.0.1", false, "err", "bad", "act-1");

        assertEquals(saved.getId(), one.getId());
        assertEquals(saved.getId(), two.getId());
        verify(auditLogRepository, times(2)).save(any(AuditLog.class));
    }
}
