package com.vegaops.ticketservice.integration.superops.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

/**
 * Maps to SuperOps TicketConversation type returned by getTicketConversationList.
 *
 * TicketConversationType enum values:
 *   DESCRIPTION       — initial ticket description / content
 *   REQ_REPLY         — reply from the requester
 *   TECH_REPLY        — reply from the technician
 *   REQ_NOTIFICATION  — automated notification to requester
 *   TECH_NOTIFICATION — automated notification to technician
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@JsonIgnoreProperties(ignoreUnknown = true)
public class SuperOpsConversation {
    private String conversationId;
    private String content;
    private String type;           // DESCRIPTION, REQ_REPLY, TECH_REPLY, REQ_NOTIFICATION, TECH_NOTIFICATION
    private String time;           // ISO timestamp e.g. "2022-06-29T10:25:10"

    // JSON leaf type — deserialized as map with keys: userId, name, email
    private Map<String, Object> user;

    // ─── Convenience getters ─────────────────────────────────────────────────

    public String getUserName() {
        if (user == null) return null;
        Object v = user.get("name");
        return v != null ? v.toString() : null;
    }

    public String getUserEmail() {
        if (user == null) return null;
        Object v = user.get("email");
        return v != null ? v.toString() : null;
    }

    public String getUserId() {
        if (user == null) return null;
        Object v = user.get("userId");
        return v != null ? v.toString() : null;
    }
}
