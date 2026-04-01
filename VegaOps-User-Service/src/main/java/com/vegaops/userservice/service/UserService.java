package com.vegaops.userservice.service;

import com.vegaops.userservice.domain.entity.User;
import com.vegaops.userservice.domain.enums.ApprovalStatus;
import com.vegaops.userservice.domain.enums.Role;
import com.vegaops.userservice.dto.request.UpdateUserRequest;
import com.vegaops.userservice.dto.response.UserDto;
import com.vegaops.userservice.exception.AccessDeniedException;
import com.vegaops.userservice.exception.UserNotFoundException;
import com.vegaops.userservice.repository.UserRepository;
import com.vegaops.userservice.security.CurrentUser;
import com.vegaops.userservice.service.email.EmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

//User Service for CRUD operations
//Implements RBAC:
//SuperAdmin/Admin: Full access
//Manager: Full CRUD
//iT Support: Read-only
//User: Own profile only
@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final KeycloakService keycloakService;
    private final EmailService emailService;
    private final SmsService smsService;
    private final IdentityServiceClient identityServiceClient;
    private final UserCacheService userCacheService;

    @Value("${app.base-url:http://localhost:3000}")
    private String appBaseUrl;

    // Get current authenticated user
    public UserDto getCurrentUser() {
        String keycloakId = CurrentUser.getUserId()
                .orElseThrow(() -> new AccessDeniedException("Not authenticated"));

        User user = userRepository.findByKeycloakId(keycloakId)
                .orElseThrow(() -> new UserNotFoundException("User not found"));

        return UserDto.fromEntity(user);
    }

    // Get user by ID
    public UserDto getUserById(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + id));

        return UserDto.fromEntity(user);
    }

    // Get all users with pagination
    public Page<UserDto> getAllUsers(Pageable pageable) {
        return userRepository.findAll(pageable).map(UserDto::fromEntity);
    }

    // Search users by username, email, first name, last name
    public Page<UserDto> searchUsers(String search, Pageable pageable) {
        return userRepository.searchUsers(search, pageable).map(UserDto::fromEntity);
    }

    // Get users by role with pagination
    public Page<UserDto> getUsersByRole(Role role, Pageable pageable) {
        return userRepository.findByRole(role, pageable).map(UserDto::fromEntity);
    }

    // Update current authenticated user
    @Transactional
    public UserDto updateCurrentUser(UpdateUserRequest request) {
        String keycloakId = CurrentUser.getUserId()
                .orElseThrow(() -> new AccessDeniedException("Not authenticated"));

        User user = userRepository.findByKeycloakId(keycloakId)
                .orElseThrow(() -> new UserNotFoundException("User not found"));

        // Users cannot change their own role
        updateUserFields(user, request, false);

        // Update in Keycloak
        keycloakService.updateUser(user.getKeycloakId(),
                request.getFirstName(),
                request.getLastName(),
                request.getEmail());

        user = userRepository.save(user);
        log.info("User {} updated their profile", user.getUsername());

        userCacheService.evictUser(user.getId().toString());
        return UserDto.fromEntity(user);
    }

    // Update user by ID (SuperAdmin/Admin only)
    @Transactional
    public UserDto updateUser(UUID id, UpdateUserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + id));

        // Only SuperAdmin/Admin can change roles
        boolean canChangeRole = CurrentUser.isAdmin();
        updateUserFields(user, request, canChangeRole);

        // Update in Keycloak
        keycloakService.updateUser(user.getKeycloakId(),
                request.getFirstName(),
                request.getLastName(),
                request.getEmail());

        // If role changed, update in Keycloak
        if (canChangeRole && request.getRole() != null && request.getRole() != user.getRole()) {
            keycloakService.assignRole(user.getKeycloakId(), request.getRole());
            user.setRole(request.getRole());
        }

        user = userRepository.save(user);
        log.info("User {} updated by admin", user.getUsername());

        userCacheService.evictUser(user.getId().toString());
        return UserDto.fromEntity(user);
    }

    // Delete user by ID
    @Transactional
    public void deleteUser(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + id));

        // Cannot delete yourself
        String currentUserId = CurrentUser.getUserId().orElse(null);
        if (user.getKeycloakId().equals(currentUserId)) {
            throw new AccessDeniedException("Cannot delete your own account");
        }

        // Cannot delete SuperAdmin
        if (user.getRole() == Role.SUPER_ADMIN && !CurrentUser.isSuperAdmin()) {
            throw new AccessDeniedException("Only SuperAdmin can delete SuperAdmin accounts");
        }

        // Delete from Keycloak
        keycloakService.deleteUser(user.getKeycloakId());

        // Delete from database
        userRepository.delete(user);
        userCacheService.evict();
        log.info("User {} deleted", user.getUsername());
    }

    // Enable/Disable user by ID
    @Transactional
    public UserDto setUserEnabled(UUID id, boolean enabled) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + id));

        user.setEnabled(enabled);
        user = userRepository.save(user);

        log.info("User {} {}", user.getUsername(), enabled ? "enabled" : "disabled");
        userCacheService.evictUser(user.getId().toString());
        return UserDto.fromEntity(user);
    }

    @Transactional
    public UserDto updateProfilePicture(String url) {
        String keycloakId = CurrentUser.getUserId()
                .orElseThrow(() -> new AccessDeniedException("Not authenticated"));

        User user = userRepository.findByKeycloakId(keycloakId)
                .orElseThrow(() -> new UserNotFoundException("User not found"));

        user.setProfilePictureUrl(url);
        user = userRepository.save(user);

        log.info("User {} updated their profile picture", user.getUsername());
        return UserDto.fromEntity(user);
    }

    // Get all users pending admin approval
    public Page<UserDto> getPendingUsers(Pageable pageable) {
        return userRepository.findByApprovalStatus(ApprovalStatus.PENDING, pageable).map(UserDto::fromEntity);
    }

    // Approve a pending user — enables their account, notifies via email + SMS, syncs to identity
    @Transactional
    public UserDto approveUser(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + id));

        user.setApprovalStatus(ApprovalStatus.APPROVED);
        user.setEnabled(true);
        user = userRepository.save(user);
        log.info("User {} approved by admin", user.getUsername());

        // Notify user via email (async)
        String loginUrl = appBaseUrl + "/auth/sign-in";
        emailService.sendAccountApprovedNotification(
                user.getEmail(), user.getFirstName(), user.getUsername(), loginUrl);

        // Notify via SMS if phone number available (async)
        smsService.sendAccountApprovedSms(user.getPhoneNumber(), user.getFirstName(), user.getUsername());

        // Sync approved user to identity service (fire-and-forget)
        identityServiceClient.syncUser(user);

        userCacheService.evictUser(user.getId().toString());
        return UserDto.fromEntity(user);
    }

    // Reject a pending user — keeps account disabled, notifies via email + SMS
    @Transactional
    public UserDto rejectUser(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + id));

        user.setApprovalStatus(ApprovalStatus.REJECTED);
        user.setEnabled(false);
        user = userRepository.save(user);
        log.info("User {} rejected by admin", user.getUsername());

        // Notify user via email (async)
        emailService.sendAccountRejectedNotification(user.getEmail(), user.getFirstName());

        // Notify via SMS if phone number available (async)
        smsService.sendAccountRejectedSms(user.getPhoneNumber(), user.getFirstName());

        userCacheService.evictUser(user.getId().toString());
        return UserDto.fromEntity(user);
    }

    // Count users by approval status (used by bell notification polling)
    public long countPendingUsers() {
        return userRepository.countByApprovalStatus(ApprovalStatus.PENDING);
    }

    // Helper method to update user field
    private void updateUserFields(User user, UpdateUserRequest request, boolean canChangeRole) {
        if (request.getFirstName() != null) {
            user.setFirstName(request.getFirstName());
        }
        if (request.getLastName() != null) {
            user.setLastName(request.getLastName());
        }
        if (request.getEmail() != null) {
            user.setEmail(request.getEmail());
        }
        if (request.getPhoneNumber() != null) {
            user.setPhoneNumber(request.getPhoneNumber());
        }
        if (request.getEnabled() != null) {
            user.setEnabled(request.getEnabled());
        }
        if (canChangeRole && request.getRole() != null) {
            user.setRole(request.getRole());
        }
    }
}
