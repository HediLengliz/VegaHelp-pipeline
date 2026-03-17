package com.vegaops.userservice.domain.entity;

import com.vegaops.userservice.domain.enums.ApprovalStatus;
import com.vegaops.userservice.domain.enums.Role;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "first_name")
    private String firstName;

    @Column(name = "last_name")
    private String lastName;

    @Column(name = "phone_number")
    private String phoneNumber;

    @Column(name = "keycloak_id", unique = true)
    private String keycloakId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(name = "email_verified")
    @Builder.Default
    private Boolean emailVerified = false;

    @Column(name = "phone_verified")
    @Builder.Default
    private Boolean phoneVerified = false;

    @Column(name = "is_enabled")
    @Builder.Default
    private Boolean enabled = true;

    @Column(name = "auth_provider")
    private String authProvider; // LOCAL, GOOGLE, MICROSOFT

    @Column(name = "provider_id")
    private String providerId;

    @Column(name = "profile_picture_url")
    private String profilePictureUrl;

    @Column(name = "last_login")
    private LocalDateTime lastLogin;

    @Column(name = "failed_login_attempts")
    @Builder.Default
    private Integer failedLoginAttempts = 0;

    @Column(name = "account_locked_until")
    private LocalDateTime accountLockedUntil;

    @Column(name = "last_password_change")
    private LocalDateTime lastPasswordChange;

    // Active Directory linking fields
    @Column(name = "ad_username")
    private String adUsername;

    @Column(name = "ad_object_guid", unique = true)
    private String adObjectGuid;

    @Column(name = "ad_display_name")
    private String adDisplayName;

    @Column(name = "ad_department")
    private String adDepartment;

    @Column(name = "ad_job_title")
    private String adJobTitle;

    @Column(name = "ad_linked")
    @Builder.Default
    private Boolean adLinked = false;

    @Column(name = "ad_linked_at")
    private LocalDateTime adLinkedAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // Account approval (admin must approve new registrations)
    @Enumerated(EnumType.STRING)
    @Column(name = "approval_status", nullable = false)
    @Builder.Default
    private ApprovalStatus approvalStatus = ApprovalStatus.APPROVED;

    // MFA fields
    @Column(name = "mfa_enabled")
    @Builder.Default
    private Boolean mfaEnabled = false;

    @Column(name = "mfa_secret", length = 500)
    private String mfaSecret;

    @Column(name = "mfa_backup_codes", length = 1000)
    private String mfaBackupCodes;

    @Column(name = "mfa_verified_at")
    private LocalDateTime mfaVerifiedAt;

    public String getFullName() {
        if (firstName != null && lastName != null) {
            return firstName + " " + lastName;
        }
        return username;
    }

    // Check if account is currently locked.
    public boolean isAccountLocked() {
        if (accountLockedUntil == null) {
            return false;
        }
        return LocalDateTime.now().isBefore(accountLockedUntil);
    }

    // Lock the account for a specified duration in minutes.
    public void lockAccount(int durationMinutes) {
        this.accountLockedUntil = LocalDateTime.now().plusMinutes(durationMinutes);
    }

    // Unlock the account and reset failed login attempts.
    public void unlockAccount() {
        this.accountLockedUntil = null;
        this.failedLoginAttempts = 0;
    }

    // Increment failed login attempts.
    public void incrementFailedLoginAttempts() {
        this.failedLoginAttempts = (this.failedLoginAttempts == null ? 0 : this.failedLoginAttempts) + 1;
    }

    // Reset failed login attempts (e.g., after successful login).
    public void resetFailedLoginAttempts() {
        this.failedLoginAttempts = 0;
    }
}
