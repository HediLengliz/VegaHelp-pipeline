package com.vegaops.userservice.dto.response;

import com.vegaops.userservice.domain.entity.User;
import com.vegaops.userservice.domain.enums.ApprovalStatus;
import com.vegaops.userservice.domain.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

// Data Transfer Object for User information. Contains user profile data excluding sensitive information like passwords ...
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDto {

    private UUID id;
    private String username;
    private String email;
    private String firstName;
    private String lastName;
    private String fullName;
    private String phoneNumber;
    private String keycloakId;
    private Role role;
    private Boolean emailVerified;
    private Boolean phoneVerified;
    private Boolean enabled;
    private String authProvider;
    private String providerId;
    private String profilePictureUrl;
    private LocalDateTime lastLogin;
    private LocalDateTime createdAt;

    // AD linking fields
    private String adUsername;
    private String adObjectGuid;
    private String adDisplayName;
    private String adDepartment;
    private String adJobTitle;
    private Boolean adLinked;

    // Approval status
    private ApprovalStatus approvalStatus;

    // MFA fields (read-only status, not secrets)
    private Boolean mfaEnabled;
    private LocalDateTime mfaVerifiedAt;

    // Convert a User entity to UserDto.
    public static UserDto fromEntity(User user) {
        if (user == null) {
            return null;
        }
        
        return UserDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .fullName(user.getFullName())
                .phoneNumber(user.getPhoneNumber())
                .keycloakId(user.getKeycloakId())
                .role(user.getRole())
                .emailVerified(user.getEmailVerified())
                .phoneVerified(user.getPhoneVerified())
                .enabled(user.getEnabled())
                .authProvider(user.getAuthProvider())
                .providerId(user.getProviderId())
                .profilePictureUrl(user.getProfilePictureUrl())
                .lastLogin(user.getLastLogin())
                .createdAt(user.getCreatedAt())
                .adUsername(user.getAdUsername())
                .adObjectGuid(user.getAdObjectGuid())
                .adDisplayName(user.getAdDisplayName())
                .adDepartment(user.getAdDepartment())
                .adJobTitle(user.getAdJobTitle())
                .adLinked(user.getAdLinked())
                .approvalStatus(user.getApprovalStatus())
                .mfaEnabled(user.getMfaEnabled())
                .mfaVerifiedAt(user.getMfaVerifiedAt())
                .build();
    }
}
