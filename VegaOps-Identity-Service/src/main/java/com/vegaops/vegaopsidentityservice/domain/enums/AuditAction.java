package com.vegaops.vegaopsidentityservice.domain.enums;

public enum AuditAction {
    AD_UNLOCK,
    AD_LOCK,
    PASSWORD_RESET,
    SESSION_TERMINATE,
    SESSION_TERMINATE_ALL,
    MFA_RESET,
    USER_LOOKUP,
    AD_USER_CREATE,
    AD_LINK,
    AD_UNLINK,
    AD_SYNC,
    AD_USER_UPDATE,
    AD_USER_DELETE
}
