package com.vegaops.vegaopsidentityservice.controller;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.integration.userservice.UserServiceClient;
import com.vegaops.vegaopsidentityservice.integration.userservice.dto.UserServiceUserDto;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import com.vegaops.vegaopsidentityservice.service.UserSyncService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class UserSyncControllerTest {
    private UserSyncService userSyncService;
    private UserServiceClient userServiceClient;
    private UserRepository userRepository;
    private UserSyncController controller;

    @BeforeEach
    void setUp() {
        userSyncService = mock(UserSyncService.class);
        userServiceClient = mock(UserServiceClient.class);
        userRepository = mock(UserRepository.class);
        controller = new UserSyncController(userSyncService, userServiceClient, userRepository);
        ReflectionTestUtils.setField(controller, "defaultStaffPassword", "P@ssw0rd");
    }

    @Test
    void syncAndUpsertEndpointsReturnOk() {
        UserServiceUserDto dto = mock(UserServiceUserDto.class);
        when(userSyncService.syncFromUserService()).thenReturn(Map.of("status", "ok"));

        assertEquals("ok", controller.syncFromUserService().getBody().get("status"));
        assertEquals("ok", controller.upsertUser(dto).getBody().get("status"));
        verify(userSyncService).upsertSingleUser(dto);
    }

    @Test
    void addToStaffAssignsCompanyAndCreatesUserInUserService() {
        UUID companyId = UUID.randomUUID();
        UserServiceUserDto dto = mock(UserServiceUserDto.class);
        User identityUser = mock(User.class);
        com.vegaops.vegaopsidentityservice.integration.userservice.dto.UserServiceUserDto created = mock(com.vegaops.vegaopsidentityservice.integration.userservice.dto.UserServiceUserDto.class);
        UUID createdId = UUID.randomUUID();

        when(dto.getEmail()).thenReturn("u@a.com");
        when(dto.getUsername()).thenReturn("user1");
        when(userRepository.findByEmail("u@a.com")).thenReturn(Optional.of(identityUser));
        when(identityUser.getId()).thenReturn(UUID.randomUUID());
        when(created.getId()).thenReturn(createdId);
        when(userServiceClient.createUser(any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any()))
                .thenReturn(created);

        Map<String, Object> body = controller.addToStaff(dto, companyId).getBody();

        assertEquals("ok", body.get("status"));
        assertEquals(true, body.get("identityUpserted"));
        assertEquals(true, body.get("userServiceCreated"));
        assertEquals(companyId.toString(), body.get("assignedToCompany"));
        verify(identityUser).setCompanyId(companyId);
        verify(userRepository).save(identityUser);
    }

    @Test
    void addToStaffHandlesUserServiceFailureGracefully() {
        UserServiceUserDto dto = mock(UserServiceUserDto.class);
        when(dto.getEmail()).thenReturn("u@a.com");
        when(dto.getUsername()).thenReturn("user1");
        when(userRepository.findByEmail("u@a.com")).thenReturn(Optional.empty());
        when(userRepository.findByUsername("user1")).thenReturn(Optional.empty());
        when(userServiceClient.createUser(any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any()))
                .thenThrow(new RuntimeException("exists"));

        Map<String, Object> body = controller.addToStaff(dto, null).getBody();
        assertEquals(false, body.get("userServiceCreated"));
    }
}
