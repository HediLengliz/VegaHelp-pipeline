package com.vegaops.ticketservice.entity.enums;

/**
 * Ticket statuses aligned to the SuperOps portal options.
 *
 * SuperOps status string → enum mapping is kept in
 * SuperOpsSyncService.mapSuperOpsStatusToVegaOps()
 * VegaOps enum → SuperOps string mapping is kept in
 * SuperOpsTicketClient.mapStatusToSuperOps()
 *
 * terminal = true means the ticket is considered closed and status syncs from
 * SuperOps
 * will be blocked (we won't reopen a closed ticket automatically).
 */
public enum TicketStatus {

    // ── Active / working ─────────────────────────────────────────────────────
    NEW("New", "Ticket created, not yet assigned", false),
    UNASSIGNED("Unassigned", "No technician assigned yet", false),
    ASSIGNED("Assigned", "Ticket assigned to a technician", false),
    WORK_IN_PROGRESS("Work In Progress", "Technician is actively working on it", false),

    // ── Waiting / on hold ────────────────────────────────────────────────────
    ON_HOLD("On Hold", "Ticket is temporarily paused", false),
    FOLLOW_UP("Follow up", "Follow-up action required", false),
    FOLLOW_UP_01("Follow-up 01", "First scheduled follow-up", false),
    FOLLOW_UP_02("Follow-up 02", "Second scheduled follow-up", false),
    FOLLOW_UP_03("Follow-up 03", "Third scheduled follow-up", false),
    WAITING_CLIENT_RESPONSE("Waiting > Client Response", "Awaiting a response from the client", false),
    WAITING_CLIENT_APPROVAL("Waiting > Client Approval", "Awaiting approval from the client", false),
    WAITING_CLIENT_VERIFICATION("Waiting > Client Verification", "Awaiting client to verify the fix", false),
    WAITING_3RD_PARTY_VENDOR("Waiting > 3rd Party Vendor", "Awaiting a third-party vendor", false),
    WAITING_PARTS_SPARES("Waiting > Parts/Spares", "Waiting for hardware parts or spares", false),
    WAITING_QUOTE_REQUEST_RMA("Waiting > Quote Request/RMA", "Waiting for a quote or RMA approval", false),
    WAITING_TECH_NEXT_ACTION("Waiting > Tech Next Action", "Technician needs to take the next action", false),

    // ── Scheduled ────────────────────────────────────────────────────────────
    SCHEDULED_MAINTENANCE("Scheduled > Maintenance", "Scheduled for a maintenance window", false),
    SCHEDULED_ON_SITE("Scheduled > On Site", "On-site visit scheduled", false),
    SCHEDULED_ONBOARDING("Scheduled > On/Off-boarding", "On-boarding or off-boarding scheduled", false),
    SCHEDULED_WITH_CLIENT("Scheduled > With Client", "Meeting or session scheduled with client", false),
    SCHEDULED_WITH_VENDOR("Scheduled > With Vendor", "Session scheduled with vendor", false),

    // ── Escalation ───────────────────────────────────────────────────────────
    ESCALATE_MANAGER_REVIEW("Escalate > Manager Review", "Escalated for manager review", false),

    // ── Client-updated ───────────────────────────────────────────────────────
    CLIENT_UPDATED("Client Updated", "Client has provided an update", false),

    // ── Terminal / closed ────────────────────────────────────────────────────
    RESOLVED("Resolved", "Solution has been provided", true),
    RESOLVED_NO_USER_RESPONSE("Resolved > No User Response", "Resolved but the user never responded", true),
    CLOSED("Closed", "Ticket has been closed after resolution", true),
    CANCELLED("Cancelled", "Ticket has been cancelled", true);

    // ─────────────────────────────────────────────────────────────────────────

    private final String displayName;
    private final String description;
    private final boolean terminal;

    TicketStatus(String displayName, String description, boolean terminal) {
        this.displayName = displayName;
        this.description = description;
        this.terminal = terminal;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getDescription() {
        return description;
    }

    public boolean isTerminal() {
        return terminal;
    }
}
