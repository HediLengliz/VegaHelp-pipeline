package com.vegaops.auditservice.entity.enums;

public enum AuditSeverity {
    LOW(1),
    MEDIUM(2),
    HIGH(3),
    CRITICAL(4);

    private final int level;

    AuditSeverity(int level) {
        this.level = level;
    }

    public int getLevel() {
        return level;
    }
}
