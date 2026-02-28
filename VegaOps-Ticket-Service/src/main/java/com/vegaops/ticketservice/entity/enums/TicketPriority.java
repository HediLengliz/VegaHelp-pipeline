package com.vegaops.ticketservice.entity.enums;

public enum TicketPriority {

    LOW(4, "Low", 72, 48),           // 72h response, 48h resolution
    MEDIUM(3, "Medium", 24, 24),      // 24h response, 24h resolution
    HIGH(2, "High", 8, 16),           // 8h response, 16h resolution
    CRITICAL(1, "Critical", 1, 4);    // 1h response, 4h resolution

    private final int level;
    private final String displayName;
    private final int responseTimeHours;
    private final int resolutionTimeHours;

    TicketPriority(int level, String displayName, int responseTimeHours, int resolutionTimeHours) {
        this.level = level;
        this.displayName = displayName;
        this.responseTimeHours = responseTimeHours;
        this.resolutionTimeHours = resolutionTimeHours;
    }

    public int getLevel() { return level; }
    public String getDisplayName() { return displayName; }
    public int getResponseTimeHours() { return responseTimeHours; }
    public int getResolutionTimeHours() { return resolutionTimeHours; }
}
