package com.vegaops.ticketservice.entity.enums;

public enum TicketStatus {
    NEW("New", "Ticket has been created but not yet processed", false),
    OPEN("Open", "Ticket has been acknowledged and is being worked on", false),
    IN_PROGRESS("In Progress", "Active work is being done on the ticket", false),
    PENDING_USER("Pending User", "Waiting for response from the requester", false),
    PENDING_VENDOR("Pending Vendor", "Waiting for third-party vendor response", false),
    ON_HOLD("On Hold", "Ticket is temporarily paused", false),
    RESOLVED("Resolved", "Solution has been provided", true),
    CLOSED("Closed", "Ticket has been closed after resolution", true),
    CANCELLED("Cancelled", "Ticket has been cancelled", true);

    private final String displayName;
    private final String description;
    private final boolean terminal;

    TicketStatus(String displayName, String description, boolean terminal) {
        this.displayName = displayName;
        this.description = description;
        this.terminal = terminal;
    }

    public String getDisplayName() { return displayName; }
    public String getDescription() { return description; }
    public boolean isTerminal() { return terminal; }
}
