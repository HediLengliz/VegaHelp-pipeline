package com.vegaops.userservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

// Authentication response containing tokens and user information. Also includes MFA-related fields for multi-step authe...
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {

    private String accessToken;
    private String refreshToken;
    private String tokenType;
    private Long expiresIn;
    private Long refreshExpiresIn;
    private UserDto user;
    
    // Optional message for additional information (e.g., backup code usage warning)
    private String message;
    
    // Indicates the account is awaiting admin approval (set on registration)
    @Builder.Default
    private Boolean pendingApproval = false;

    // ============== MFA Fields ==============
    
    // Indicates whether MFA verification is required to complete login. When true, the client must call /auth/mfa/verify wi...
    @Builder.Default
    private Boolean requiresMfa = false;
    
    // Temporary token for MFA verification. This token is returned when the password is correct but MFA needs to be verifie...
    private String mfaToken;
}
