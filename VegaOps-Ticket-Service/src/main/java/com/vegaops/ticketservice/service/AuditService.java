package com.vegaops.ticketservice.service;

import com.vegaops.ticketservice.dto.response.HistoryResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.List;
import java.util.UUID;

// Helpdesk-oriented Audit Service. Implements the "Auditing as a Functionality" approach.
public interface AuditService {

    // Core logging function inspired by helpdesk best practices.
    void log(UUID ticketId,
            String ticketNumber,
            String action,
            String field,
            String oldValue,
            String newValue,
            String performedBy,
            String performedByName,
            String description);

    // Specialized helpdesk action logging.
    void logStatusChange(UUID ticketId, String ticketNumber, String oldStatus, String newStatus, String userId,
            String userName);

    void logAssignment(UUID ticketId, String ticketNumber, String oldAssignee, String newAssignee, String userId,
            String userName);

    // Retrieve audit history for a specific ticket.
    List<HistoryResponse> getTicketHistory(UUID ticketId);

    Page<HistoryResponse> getAllAudits(Pageable pageable);
}
