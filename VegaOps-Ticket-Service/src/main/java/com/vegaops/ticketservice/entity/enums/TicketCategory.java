package com.vegaops.ticketservice.entity.enums;

public enum TicketCategory {
    HARDWARE("Hardware", "Physical device issues"),
    SOFTWARE("Software", "Application and software issues"),
    NETWORK("Network", "Connectivity and network issues"),
    EMAIL("Email", "Email and communication issues"),
    ACCOUNT_ACCESS("Account Access", "Login and access issues"),
    PASSWORD_RESET("Password Reset", "Password related requests"),
    MFA("MFA", "Multi-factor authentication issues"),
    VPN("VPN", "Virtual private network issues"),
    PRINTER("Printer", "Printing device issues"),
    SECURITY("Security", "Security concerns and incidents"),
    DATA_RECOVERY("Data Recovery", "Data loss and recovery"),
    NEW_REQUEST("New Request", "New service or equipment request"),
    CHANGE_REQUEST("Change Request", "Change to existing service"),
    OTHER("Other", "Miscellaneous issues");

    private final String displayName;
    private final String description;

    TicketCategory(String displayName, String description) {
        this.displayName = displayName;
        this.description = description;
    }

    public String getDisplayName() { return displayName; }
    public String getDescription() { return description; }
}
