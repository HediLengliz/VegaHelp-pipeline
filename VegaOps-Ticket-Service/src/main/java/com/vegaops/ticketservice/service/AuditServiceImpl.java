package com.vegaops.ticketservice.service;

import com.vegaops.ticketservice.dto.response.HistoryResponse;
import com.vegaops.ticketservice.entity.TicketHistory;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import com.vegaops.ticketservice.repository.TicketHistoryRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditServiceImpl implements AuditService {

    private final TicketHistoryRepository historyRepository;

    @Override
    public void log(UUID ticketId, String ticketNumber, String action, String field,
            String oldValue, String newValue, String performedBy,
            String performedByName, String description) {

        TicketHistory history = TicketHistory.builder()
                .ticketId(ticketId)
                .ticketNumber(ticketNumber)
                .action(action)
                .field(field)
                .oldValue(oldValue)
                .newValue(newValue)
                .performedById(performedBy)
                .performedByName(performedByName)
                .description(description)
                .createdAt(LocalDateTime.now())
                .build();

        historyRepository.save(history);
        log.debug("Audit logged for ticket {}: {}", ticketNumber, action);
    }

    @Override
    public void logStatusChange(UUID ticketId, String ticketNumber, String oldStatus,
            String newStatus, String userId, String userName) {
        log(ticketId, ticketNumber, "STATUS_CHANGED", "status", oldStatus, newStatus,
                userId, userName, "Status changed from " + oldStatus + " to " + newStatus);
    }

    @Override
    public void logAssignment(UUID ticketId, String ticketNumber, String oldAssignee,
            String newAssignee, String userId, String userName) {
        log(ticketId, ticketNumber, "ASSIGNED", "assignee", oldAssignee, newAssignee,
                userId, userName, "Ticket assigned to " + newAssignee);
    }

    @Override
    public List<HistoryResponse> getTicketHistory(UUID ticketId) {
        return historyRepository.findByTicketIdOrderByCreatedAtDesc(ticketId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public Page<HistoryResponse> getAllAudits(Pageable pageable) {
        return historyRepository.findAll(pageable).map(this::mapToResponse);
    }

    private HistoryResponse mapToResponse(TicketHistory history) {
        return HistoryResponse.builder()
                .id(history.getId())
                .action(history.getAction())
                .field(history.getField())
                .oldValue(history.getOldValue())
                .newValue(history.getNewValue())
                .description(history.getDescription())
                .performedById(history.getPerformedById())
                .performedByName(history.getPerformedByName())
                .performedByRole(history.getPerformedByRole())
                .createdAt(history.getCreatedAt())
                .build();
    }
}
