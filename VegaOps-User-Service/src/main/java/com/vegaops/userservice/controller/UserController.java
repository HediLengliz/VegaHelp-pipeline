package com.vegaops.userservice.controller;

import com.vegaops.userservice.domain.enums.Role;
import com.vegaops.userservice.dto.request.LinkAdAccountRequest;
import com.vegaops.userservice.dto.request.UpdateUserRequest;
import com.vegaops.userservice.dto.response.ApiResponse;
import com.vegaops.userservice.dto.response.UserDto;
import com.vegaops.userservice.service.AdLinkingService;
import com.vegaops.userservice.service.KeycloakService;
import com.vegaops.userservice.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.vegaops.userservice.service.FileStorageService;

import java.util.UUID;

// User Controller - CRUD operations with RBAC Endpoints: - GET /users/me - Any authenticated user - PUT /users/me - Any...
@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "User Management", description = "User CRUD operations")
@SecurityRequirement(name = "bearerAuth")
public class UserController {

    private final UserService userService;
    private final FileStorageService fileStorageService;
    private final AdLinkingService adLinkingService;
    private final com.vegaops.userservice.repository.UserRepository userRepository;
    private final KeycloakService keycloakService;

    // ==================== CURRENT USER PROFILE ====================

    // Get current user's profile Any authenticated user can access their own profile
    @GetMapping("/me")
    @Operation(summary = "Get current user profile", description = "Get the authenticated user's profile")
    public ResponseEntity<ApiResponse<UserDto>> getCurrentUser() {
        UserDto user = userService.getCurrentUser();
        return ResponseEntity.ok(ApiResponse.success(user));
    }

    // Update current user's profile Any authenticated user can update their own profile
    @PutMapping("/me")
    @Operation(summary = "Update current user profile", description = "Update the authenticated user's profile")
    public ResponseEntity<ApiResponse<UserDto>> updateCurrentUser(
            @Valid @RequestBody UpdateUserRequest request) {

        UserDto user = userService.updateCurrentUser(request);
        return ResponseEntity.ok(ApiResponse.success("Profile updated", user));
    }

    // Upload profile picture
    @PostMapping("/me/profile-picture")
    @Operation(summary = "Upload profile picture", description = "Upload a new profile picture for the current user")
    public ResponseEntity<ApiResponse<UserDto>> uploadProfilePicture(
            @RequestParam("file") MultipartFile file) {

        String fileName = fileStorageService.storeFile(file, "profiles");
        // Create URL path that matches the static resource handler
        String profilePictureUrl = "/uploads/" + fileName;

        UserDto user = userService.updateProfilePicture(profilePictureUrl);
        return ResponseEntity.ok(ApiResponse.success("Profile picture updated", user));
    }

    // Get all users
    @GetMapping
    @Operation(summary = "Get all users", description = "Get paginated list of all users")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager', 'itSupport')")
    public ResponseEntity<ApiResponse<Page<UserDto>>> getAllUsers(
            @PageableDefault(size = 20) Pageable pageable) {

        Page<UserDto> users = userService.getAllUsers(pageable);
        return ResponseEntity.ok(ApiResponse.success(users));
    }

    // Internal endpoint for service-to-service sync (no user auth required)
    @GetMapping("/internal")
    @Operation(summary = "Internal: list all users for sync", description = "Used by identity service for bulk sync")
    public ResponseEntity<ApiResponse<Page<UserDto>>> getAllUsersInternal(
            @PageableDefault(size = 200) Pageable pageable) {

        Page<UserDto> users = userService.getAllUsers(pageable);
        return ResponseEntity.ok(ApiResponse.success(users));
    }

    // Search users SuperAdmin, Admin, Manager, IT Support can access
    @GetMapping("/search")
    @Operation(summary = "Search users", description = "Search users by username, email, or name")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager', 'itSupport')")
    public ResponseEntity<ApiResponse<Page<UserDto>>> searchUsers(
            @RequestParam String q,
            @PageableDefault(size = 20) Pageable pageable) {

        Page<UserDto> users = userService.searchUsers(q, pageable);
        return ResponseEntity.ok(ApiResponse.success(users));
    }

    // Get users by role SuperAdmin, Admin, Manager, IT Support can access
    @GetMapping("/role/{role}")
    @Operation(summary = "Get users by role", description = "Get users filtered by role")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager', 'itSupport')")
    public ResponseEntity<ApiResponse<Page<UserDto>>> getUsersByRole(
            @PathVariable Role role,
            @PageableDefault(size = 20) Pageable pageable) {

        Page<UserDto> users = userService.getUsersByRole(role, pageable);
        return ResponseEntity.ok(ApiResponse.success(users));
    }

    // get user by uid
    @GetMapping("/{id}")
    @Operation(summary = "Get user by ID", description = "Get a specific user by UUID")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager', 'itSupport')")
    public ResponseEntity<ApiResponse<UserDto>> getUserById(@PathVariable UUID id) {
        UserDto user = userService.getUserById(id);
        return ResponseEntity.ok(ApiResponse.success(user));
    }

    // update user
    @PutMapping("/{id}")
    @Operation(summary = "Update user", description = "Update a user's information")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager')")
    public ResponseEntity<ApiResponse<UserDto>> updateUser(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateUserRequest request) {

        UserDto user = userService.updateUser(id, request);
        return ResponseEntity.ok(ApiResponse.success("User updated", user));
    }

    // change user role
    @PatchMapping("/{id}/role")
    @Operation(summary = "Change user role", description = "Change a user's role")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager')")
    public ResponseEntity<ApiResponse<UserDto>> changeUserRole(
            @PathVariable UUID id,
            @RequestParam String role) {

        UpdateUserRequest request = UpdateUserRequest.builder()
                .role(Role.valueOf(role.toUpperCase()))
                .build();
        UserDto user = userService.updateUser(id, request);
        return ResponseEntity.ok(ApiResponse.success("Role updated to " + role, user));
    }

    // enable / disable user
    @PatchMapping("/{id}/status")
    @Operation(summary = "Enable/Disable user", description = "Change user enabled status")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager')")
    public ResponseEntity<ApiResponse<UserDto>> setUserStatus(
            @PathVariable UUID id,
            @RequestParam boolean enabled) {

        UserDto user = userService.setUserEnabled(id, enabled);
        String action = enabled ? "enabled" : "disabled";
        return ResponseEntity.ok(ApiResponse.success("User " + action, user));
    }

    // Delete USer
    @DeleteMapping("/{id}")
    @Operation(summary = "Delete user", description = "Delete a user (SuperAdmin/Admin only)")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin')")
    public ResponseEntity<ApiResponse<Void>> deleteUser(@PathVariable UUID id) {
        userService.deleteUser(id);
        return ResponseEntity.ok(ApiResponse.success("User deleted", null));
    }

    // ==================== APPROVAL MANAGEMENT ====================

    @GetMapping("/pending")
    @Operation(summary = "Get pending users", description = "Get users awaiting admin approval")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager')")
    public ResponseEntity<ApiResponse<Page<UserDto>>> getPendingUsers(
            @PageableDefault(size = 20) Pageable pageable) {
        Page<UserDto> users = userService.getPendingUsers(pageable);
        return ResponseEntity.ok(ApiResponse.success(users));
    }

    @PatchMapping("/{id}/approve")
    @Operation(summary = "Approve user", description = "Approve a pending user registration")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager')")
    public ResponseEntity<ApiResponse<UserDto>> approveUser(@PathVariable UUID id) {
        UserDto user = userService.approveUser(id);
        return ResponseEntity.ok(ApiResponse.success("User approved", user));
    }

    @PatchMapping("/{id}/reject")
    @Operation(summary = "Reject user", description = "Reject a pending user registration")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager')")
    public ResponseEntity<ApiResponse<UserDto>> rejectUser(@PathVariable UUID id) {
        UserDto user = userService.rejectUser(id);
        return ResponseEntity.ok(ApiResponse.success("User rejected", user));
    }

    @GetMapping("/pending/count")
    @Operation(summary = "Count pending users", description = "Returns the number of users awaiting admin approval (for bell icon notification)")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager')")
    public ResponseEntity<ApiResponse<Long>> getPendingCount() {
        return ResponseEntity.ok(ApiResponse.success(userService.countPendingUsers()));
    }

    // ==================== AD LINKING ====================

    @PostMapping("/{id}/link-ad")
    @Operation(summary = "Link user to AD account",
               description = "Link a web user to their Active Directory account using AD username. The AD objectGuid becomes the common identifier across all services.")
    @Tag(name = "AD Linking")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'itSupport')")
    public ResponseEntity<ApiResponse<UserDto>> linkAdAccount(
            @PathVariable UUID id,
            @Valid @RequestBody LinkAdAccountRequest request) {

        UserDto user = adLinkingService.linkAdAccount(id, request.getAdUsername());
        return ResponseEntity.ok(ApiResponse.success("AD account linked successfully", user));
    }

    @DeleteMapping("/{id}/link-ad")
    @Operation(summary = "Unlink AD account", description = "Remove the AD link from a web user")
    @Tag(name = "AD Linking")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin')")
    public ResponseEntity<ApiResponse<UserDto>> unlinkAdAccount(@PathVariable UUID id) {
        UserDto user = adLinkingService.unlinkAdAccount(id);
        return ResponseEntity.ok(ApiResponse.success("AD account unlinked", user));
    }

    @GetMapping("/{id}/ad-status")
    @Operation(summary = "Get live AD status for a linked user",
               description = "Returns live Active Directory status (locked, enabled, password expired) for a user linked to AD")
    @Tag(name = "AD Linking")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager', 'itSupport')")
    public ResponseEntity<ApiResponse<Object>> getAdStatus(@PathVariable UUID id) {
        Object status = adLinkingService.getAdStatus(id);
        return ResponseEntity.ok(ApiResponse.success(status));
    }

    @PostMapping("/{id}/sync-ad")
    @Operation(summary = "Sync AD info", description = "Refresh AD fields (department, title, display name) from Active Directory")
    @Tag(name = "AD Linking")
    @PreAuthorize("hasAnyRole('superadmin', 'Admin', 'Manager', 'itSupport')")
    public ResponseEntity<ApiResponse<UserDto>> syncAdInfo(@PathVariable UUID id) {
        UserDto user = adLinkingService.syncAdInfo(id);
        return ResponseEntity.ok(ApiResponse.success("AD info synced", user));
    }

    @GetMapping("/me/ad-status")
    @Operation(summary = "Get own AD status", description = "Get your own live Active Directory status if your account is linked to AD")
    @Tag(name = "AD Linking")
    public ResponseEntity<ApiResponse<Object>> getMyAdStatus() {
        UserDto currentUser = userService.getCurrentUser();
        if (!Boolean.TRUE.equals(currentUser.getAdLinked())) {
            return ResponseEntity.ok(ApiResponse.error("Your account is not linked to Active Directory"));
        }
        Object status = adLinkingService.getAdStatus(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(status));
    }

    // ==================== INTERNAL SERVICE-TO-SERVICE ====================

    // This endpoint is intended for the identity service to provision users that have authenticated via Azure AD SSO. It creates or updates a user with APPROVED status and enabled=true, and links the AD account using the provided AD object GUID. Idempotent: if a user with the same email or username already exists, it will update the AD fields if not already set, but won't create a duplicate user.
    @PostMapping("/internal/provision")
    @Operation(summary = "Internal: provision Azure AD user into VegaOps",
               description = "Service-to-service endpoint. Creates user as APPROVED+enabled. Idempotent.")
    public ResponseEntity<ApiResponse<UserDto>> provisionInternalUser(
            @RequestBody java.util.Map<String, String> body) {

        String username   = body.get("username");
        String email      = body.get("email");
        String firstName  = body.getOrDefault("firstName", "");
        String lastName   = body.getOrDefault("lastName", "");
        String roleStr    = body.getOrDefault("role", "USER");
        String password   = body.getOrDefault("password", java.util.UUID.randomUUID().toString());
        String adUsername = body.get("adUsername");
        String adGuid     = body.get("adObjectGuid");
        String adDept     = body.get("adDepartment");
        String adTitle    = body.get("adJobTitle");
        String adDisplay  = body.get("adDisplayName");

        if (username == null || username.isBlank() || email == null || email.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("username and email are required"));
        }

        // Idempotency: return existing user if already provisioned
        com.vegaops.userservice.domain.entity.User existing =
                userRepository.findByEmail(email)
                        .or(() -> userRepository.findByUsername(username))
                        .orElse(null);
        if (existing != null) {
            // Update AD fields if not already set
            boolean dirty = false;
            if (adGuid != null && !adGuid.isBlank() && !adGuid.equals(existing.getAdObjectGuid())) {
                existing.setAdObjectGuid(adGuid);
                existing.setAdUsername(adUsername);
                existing.setAdDisplayName(adDisplay);
                existing.setAdDepartment(adDept);
                existing.setAdJobTitle(adTitle);
                existing.setAdLinked(true);
                existing.setAdLinkedAt(java.time.LocalDateTime.now());
                dirty = true;
            }
            if (dirty) userRepository.save(existing);
            return ResponseEntity.ok(ApiResponse.success("User already exists — AD fields updated", UserDto.fromEntity(existing)));
        }

        // Parse role safely
        com.vegaops.userservice.domain.enums.Role role;
        try {
            role = com.vegaops.userservice.domain.enums.Role.valueOf(roleStr.toUpperCase());
        } catch (IllegalArgumentException e) {
            role = com.vegaops.userservice.domain.enums.Role.IT_SUPPORT;
        }

        // Optionally register in Keycloak for password-based fallback login
        String keycloakId = null;
        try {
            com.vegaops.userservice.dto.request.RegisterRequest kcReq =
                    com.vegaops.userservice.dto.request.RegisterRequest.builder()
                            .username(username)
                            .email(email)
                            .firstName(firstName)
                            .lastName(lastName)
                            .password(password)
                            .role(role)
                            .build();
            keycloakId = keycloakService.createUser(kcReq);
        } catch (Exception e) {
            log.warn("Keycloak registration skipped for {} ({}): {}", username, email, e.getMessage());
        }

        com.vegaops.userservice.domain.entity.User user =
                com.vegaops.userservice.domain.entity.User.builder()
                        .username(username)
                        .email(email)
                        .firstName(firstName)
                        .lastName(lastName)
                        .role(role)
                        .keycloakId(keycloakId)
                        .enabled(true)
                        .emailVerified(true)
                        .approvalStatus(com.vegaops.userservice.domain.enums.ApprovalStatus.APPROVED)
                        .authProvider("MICROSOFT")
                        .adUsername(adUsername)
                        .adObjectGuid(adGuid)
                        .adDisplayName(adDisplay)
                        .adDepartment(adDept)
                        .adJobTitle(adTitle)
                        .adLinked(adGuid != null && !adGuid.isBlank())
                        .adLinkedAt(adGuid != null && !adGuid.isBlank() ? java.time.LocalDateTime.now() : null)
                        .build();

        user = userRepository.save(user);
        log.info("Provisioned internal user: {} ({}) id={}", username, email, user.getId());
        return ResponseEntity.ok(ApiResponse.success("User provisioned successfully", UserDto.fromEntity(user)));
    }
}