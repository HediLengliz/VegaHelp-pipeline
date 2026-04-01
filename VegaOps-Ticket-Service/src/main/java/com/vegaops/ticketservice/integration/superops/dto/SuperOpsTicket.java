package com.vegaops.ticketservice.integration.superops.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.util.Map;

/**
 * Mirrors the SuperOps GraphQL Ticket type.
 * Ref: https://developer.superops.com/msp
 *
 * Key findings from live API:
 * - ticketId → SuperOps internal ID
 * - displayId → Human-readable number (e.g. "TKT-0001")
 * - requester → JSON leaf type (Map), NOT a nested object with subfields
 * - technician → JSON leaf type (Map), NOT a nested object with subfields
 * - description → NOT a direct field on Ticket type
 */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class SuperOpsTicket {

    @JsonProperty("ticketId")
    private String ticketId;

    @JsonProperty("displayId")
    private String displayId;

    private String subject;
    private String status;
    private String priority;
    private String category;
    private String resolutionCode;

    /**
     * SuperOps ticket body / notes.
     * SuperOps exposes this as "notes" on the Ticket type (not "description").
     * It may be null if the ticket has no body text.
     */
    private String notes;

    @JsonProperty("createdTime")
    private String createdTime;

    @JsonProperty("updatedTime")
    private String updatedTime;

    // JSON leaf types — deserialized as maps
    private Map<String, Object> requester;
    private Map<String, Object> technician;
    private Map<String, Object> client;
    private Map<String, Object> site;

    @JsonProperty("ticketType")
    private String ticketType;

    // SLA fields from SuperOps
    private Map<String, Object> sla;
    private String firstResponseDueTime;
    private String firstResponseTime;
    private Boolean firstResponseViolated;
    private String resolutionDueTime;
    private String resolutionTime;
    private Boolean resolutionViolated;

    // ─── Convenience getters ─────────────────────────────────────────────────

    public String getSlaId() {
        if (sla == null) return null;
        Object v = sla.get("id");
        return v != null ? v.toString() : null;
    }

    public String getSlaName() {
        if (sla == null) return null;
        Object v = sla.get("name");
        return v != null ? v.toString() : null;
    }

    public String getTechnicianId() {
        if (technician == null) return null;
        Object v = technician.get("userId");
        return v != null ? v.toString() : null;
    }

    public String getRequesterEmail() {
        if (requester == null)
            return null;
        Object v = requester.get("email");
        return v != null ? v.toString() : null;
    }

    public String getRequesterName() {
        if (requester == null)
            return null;
        Object v = requester.get("name");
        return v != null ? v.toString() : null;
    }

    public String getTechnicianEmail() {
        if (technician == null)
            return null;
        Object v = technician.get("email");
        return v != null ? v.toString() : null;
    }

    public String getTechnicianName() {
        if (technician == null)
            return null;
        Object v = technician.get("name");
        return v != null ? v.toString() : null;
    }

    public String getClientId() {
        if (client == null)
            return null;
        Object v = client.get("accountId");
        return v != null ? v.toString() : null;
    }

    public String getClientName() {
        if (client == null)
            return null;
        Object v = client.get("name");
        return v != null ? v.toString() : null;
    }

    public String getSiteName() {
        if (site == null)
            return null;
        Object v = site.get("name");
        return v != null ? v.toString() : null;
    }

    public String getSiteId() {
        if (site == null)
            return null;
        Object v = site.get("id");
        return v != null ? v.toString() : null;
    }
}
