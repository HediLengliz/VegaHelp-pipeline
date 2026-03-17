package com.vegaops.vegaopsidentityservice.domain.entity;

import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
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

    @Column(name = "keycloak_id", unique = true)
    private String keycloakId;

    @Column(name = "display_name")
    private String displayName;

    @Column(name = "ad_object_id", unique = true)
    private String adObjectId;

    @Column(name = "upn")
    private String userPrincipalName;

    private String department;

    private String jobTitle;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserStatus status;

    @Column(name = "mfa_enabled")
    private Boolean mfaEnabled;

    @Column(name = "last_password_reset")
    private LocalDateTime lastPasswordReset;

    @Column(name = "last_login")
    private LocalDateTime lastLogin;

    @Column(name = "lockout_time")
    private LocalDateTime lockoutTime;

    @Column(name = "company_id")
    private UUID companyId;

    @Column(name = "superops_user_id")
    private String superOpsUserId;

    /** MANUAL = registered in VegaOps, SUPEROPS = imported from SuperOps portal */
    @Column(name = "source", nullable = false)
    @Builder.Default
    private String source = "MANUAL";

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
