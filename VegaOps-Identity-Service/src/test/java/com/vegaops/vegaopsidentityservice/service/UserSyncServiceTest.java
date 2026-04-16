package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import com.vegaops.vegaopsidentityservice.integration.userservice.UserServiceClient;
import com.vegaops.vegaopsidentityservice.integration.userservice.dto.PageResponse;
import com.vegaops.vegaopsidentityservice.integration.userservice.dto.UserServiceUserDto;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class UserSyncServiceTest {

    private UserRepository userRepository;
    private UserServiceClient userServiceClient;
    private UserSyncService service;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        userServiceClient = mock(UserServiceClient.class);
        service = new UserSyncService(userRepository, userServiceClient);

        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void syncFromUserServiceCountsCreatedUpdatedAndReplaced() {
        UserServiceUserDto createdDto = dto(UUID.randomUUID(), "new", "new@x.com", "k1", true);
        UserServiceUserDto updatedDto = dto(UUID.randomUUID(), "upd", "upd@x.com", "k2", true);
        UserServiceUserDto replacedDto = dto(UUID.randomUUID(), "rep", "rep@x.com", "k3", false);

        PageResponse<UserServiceUserDto> page = new PageResponse<>();
        page.setContent(List.of(createdDto, updatedDto, replacedDto));
        page.setTotalPages(1);
        when(userServiceClient.fetchUsers(0, 200)).thenReturn(page);

        when(userRepository.findForUpdateByKeycloakId("k1")).thenReturn(Optional.empty());
        when(userRepository.findForUpdateByEmail("new@x.com")).thenReturn(Optional.empty());
        when(userRepository.findForUpdateByUsername("new")).thenReturn(Optional.empty());

        User existingForUpdate = User.builder().id(updatedDto.getId()).username("old").email("old@x.com").status(UserStatus.ACTIVE).build();
        when(userRepository.findForUpdateByKeycloakId("k2")).thenReturn(Optional.of(existingForUpdate));

        User existingForReplace = User.builder().id(UUID.randomUUID()).username("rep").email("rep@x.com").status(UserStatus.ACTIVE).build();
        when(userRepository.findForUpdateByKeycloakId("k3")).thenReturn(Optional.of(existingForReplace));

        Map<String, Object> result = service.syncFromUserService();

        assertEquals(3, result.get("total"));
        assertEquals(1, result.get("created"));
        assertEquals(1, result.get("updated"));
        assertEquals(1, result.get("replaced"));
        verify(userRepository).delete(existingForReplace);
        
        // Cover pagination break on null content
        PageResponse<UserServiceUserDto> pageNull = new PageResponse<>();
        pageNull.setContent(null);
        when(userServiceClient.fetchUsers(1, 200)).thenReturn(pageNull);
        service.syncFromUserService(); // Should not crash
        
        when(userServiceClient.fetchUsers(0, 200)).thenReturn(null);
        service.syncFromUserService(); // Should break immediately
    }

    @Test
    void upsertSingleAndScheduledSyncBranchCoverage() {
        UserServiceUserDto dto = dto(UUID.randomUUID(), "single", "single@x.com", "k9", true);
        
        // Modify dto to hit missing branches
        dto.setKeycloakId(null);
        dto.setAdUsername("");
        dto.setFirstName("");
        dto.setLastName(null);
        
        when(userRepository.findForUpdateByEmail("single@x.com")).thenReturn(Optional.empty());
        when(userRepository.findForUpdateByUsername("single")).thenReturn(Optional.empty());

        service.upsertSingleUser(dto);
        verify(userRepository, atLeastOnce()).save(any(User.class));

        // Test findExisting via email or username
        UserServiceUserDto existingByEmail = dto(UUID.randomUUID(), "byemail", "byemail@x.com", null, false);
        when(userRepository.findForUpdateByEmail("byemail@x.com")).thenReturn(Optional.of(User.builder().id(existingByEmail.getId()).build()));
        service.upsertSingleUser(existingByEmail);
        
        UserServiceUserDto existingByUsn = dto(UUID.randomUUID(), "byusn", null, null, false);
        when(userRepository.findForUpdateByUsername("byusn")).thenReturn(Optional.of(User.builder().id(existingByUsn.getId()).build()));
        service.upsertSingleUser(existingByUsn);
        
        ReflectionTestUtils.setField(service, "syncEnabled", false);
        service.scheduledSync();
        verifyNoMoreInteractions(userServiceClient);

        ReflectionTestUtils.setField(service, "syncEnabled", true);
        PageResponse<UserServiceUserDto> empty = new PageResponse<>();
        empty.setContent(List.of());
        empty.setTotalPages(1);
        when(userServiceClient.fetchUsers(0, 200)).thenReturn(empty);

        service.scheduledSync();
        verify(userServiceClient, atLeastOnce()).fetchUsers(0, 200);
        
        // Throw exception to cover scheduledSync catch block
        when(userServiceClient.fetchUsers(0, 200)).thenThrow(new RuntimeException("failed"));
        service.scheduledSync(); // Should just log and swallow
    }

    private UserServiceUserDto dto(UUID id, String username, String email, String keycloakId, boolean enabled) {
        UserServiceUserDto dto = new UserServiceUserDto();
        dto.setId(id);
        dto.setUsername(username);
        dto.setEmail(email);
        dto.setFirstName("F");
        dto.setLastName("L");
        dto.setKeycloakId(keycloakId);
        dto.setEnabled(enabled);
        dto.setMfaEnabled(true);
        dto.setAdUsername(email);
        dto.setAdObjectGuid("ad-" + username);
        dto.setAdDepartment("IT");
        dto.setAdJobTitle("Engineer");
        return dto;
    }
}