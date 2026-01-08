package com.vegaops.vegaopsidentityservice.dto.response;

import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import jdk.jfr.DataAmount;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
@Builder
@Data
public class UserStatusResponse {
    private String userId;
    private String username;
    private String email;
    private String displayName;
    private String department;
    private UserStatus status;
    private Boolean mfaEnabled;
    private LocalDateTime lastPasswordReset;
    private LocalDateTime lastLogin;
    private LocalDateTime lockoutTime;
    private Boolean isLocked;
    private Boolean isDisabled;
    private Boolean passwordExpired;
}
