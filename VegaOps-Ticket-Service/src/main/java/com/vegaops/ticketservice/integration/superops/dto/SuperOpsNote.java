package com.vegaops.ticketservice.integration.superops.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

/**
 * Maps to SuperOps Note type returned by getTicketNoteList.
 *
 * NotePrivacyType enum values:
 *   PUBLIC  — visible to requester
 *   PRIVATE — internal, only technicians see this
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@JsonIgnoreProperties(ignoreUnknown = true)
public class SuperOpsNote {
    private String noteId;
    private String content;
    private String privacyType;    // PUBLIC or PRIVATE
    private String time;           // ISO timestamp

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
}
