package com.vegaops.ticketservice.controller;

import com.vegaops.ticketservice.dto.request.*;
import com.vegaops.ticketservice.dto.response.*;
import com.vegaops.ticketservice.entity.enums.TicketStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import com.vegaops.ticketservice.service.TicketService;

import java.util.List;
import java.util.UUID;
import java.util.Map;

@RestController
@RequestMapping("/tickets")
@RequiredArgsConstructor
@Tag(name = "Ticket Service", description = "IT Helpdesk Ticketing API")
public class TicketController {

    private final TicketService ticketService;

    @PostMapping("/createticket")
    @Operation(summary = "Create a new ticket")
    public ResponseEntity<TicketResponse> createTicket(
            @Valid @RequestBody CreateTicketRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt.getSubject();
        String userName = jwt.getClaimAsString("name");
        String userEmail = jwt.getClaimAsString("email");

        TicketResponse response = ticketService.createTicket(request, userId, userName, userEmail);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/getticket/{id}")
    @Operation(summary = "Get ticket by ID")
    public ResponseEntity<TicketResponse> getTicket(@PathVariable UUID id) {
        return ResponseEntity.ok(ticketService.getTicket(id));
    }

    @GetMapping("/getticketbynumber/{ticketNumber}")
    @Operation(summary = "Get ticket by ticket number")
    public ResponseEntity<TicketResponse> getTicketByNumber(@PathVariable String ticketNumber) {
        return ResponseEntity.ok(ticketService.getTicketByNumber(ticketNumber));
    }

    @GetMapping("/getticketdetail/{id}")
    @Operation(summary = "Get ticket with full details (comments, attachments, history)")
    public ResponseEntity<TicketDetailResponse> getTicketDetail(@PathVariable UUID id) {
        return ResponseEntity.ok(ticketService.getTicketDetail(id));
    }

    @GetMapping("/getticketdetailbynumber/{ticketNumber}")
    @Operation(summary = "Get ticket detail by ticket number")
    public ResponseEntity<TicketDetailResponse> getTicketDetailByNumber(@PathVariable String ticketNumber) {
        return ResponseEntity.ok(ticketService.getTicketDetailByNumber(ticketNumber));
    }

    @PutMapping("/updateticket/{id}")
    @Operation(summary = "Update ticket")
    public ResponseEntity<TicketResponse> updateTicket(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateTicketRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt.getSubject();
        String userName = jwt.getClaimAsString("name");
        List<String> roles = jwt.getClaimAsStringList("realm_access.roles");

        // Check if user has permission to update this ticket
        boolean isUser = roles != null && roles.contains("USER") &&
                        !roles.contains("ADMIN") && !roles.contains("AGENT");

        if (isUser) {
            // USER role can only update their own tickets
            TicketResponse ticket = ticketService.getTicket(id);
            if (!userId.equals(ticket.getRequesterId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(null);
            }
        }

        return ResponseEntity.ok(ticketService.updateTicket(id, request, userId, userName));
    }

    @PostMapping("/assignticket/{id}")
    @Operation(summary = "Assign ticket to an agent")
    public ResponseEntity<TicketResponse> assignTicket(
            @PathVariable UUID id,
            @Valid @RequestBody AssignTicketRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt.getSubject();
        String userName = jwt.getClaimAsString("name");

        return ResponseEntity.ok(ticketService.assignTicket(id, request, userId, userName));
    }

    @PostMapping("/escalateticket/{id}")
    @Operation(summary = "Escalate ticket")
    public ResponseEntity<TicketResponse> escalateTicket(
            @PathVariable UUID id,
            @Valid @RequestBody EscalateTicketRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt.getSubject();
        String userName = jwt.getClaimAsString("name");

        return ResponseEntity.ok(ticketService.escalateTicket(id, request, userId, userName));
    }

    @PostMapping("/resolveticket/{id}")
    @Operation(summary = "Resolve ticket")
    public ResponseEntity<TicketResponse> resolveTicket(
            @PathVariable UUID id,
            @RequestParam String resolution,
            @RequestParam(required = false) String resolutionCode,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt.getSubject();
        String userName = jwt.getClaimAsString("name");

        return ResponseEntity.ok(ticketService.resolveTicket(id, resolution, resolutionCode, userId, userName));
    }

    @PostMapping("/{id}/close")
    @Operation(summary = "Close ticket")
    public ResponseEntity<TicketResponse> closeTicket(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        String userId = jwt != null ? jwt.getSubject() : "system";
        String userName = jwt != null ? jwt.getClaimAsString("name") : "System";
        return ResponseEntity.ok(ticketService.closeTicket(id, userId, userName));
    }

    @PostMapping("/{id}/reopen")
    @Operation(summary = "Reopen ticket")
    public ResponseEntity<TicketResponse> reopenTicket(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        String userId = jwt != null ? jwt.getSubject() : "system";
        String userName = jwt != null ? jwt.getClaimAsString("name") : "System";
        return ResponseEntity.ok(ticketService.reopenTicket(id, userId, userName));
    }

    @DeleteMapping("/deleteticket/{id}")
    @Operation(summary = "Delete ticket")
    public ResponseEntity<Void> deleteTicket(
            @PathVariable UUID id,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt.getSubject();
        String userName = jwt.getClaimAsString("name");

        ticketService.deleteTicket(id, userId, userName);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/getalltickets")
    @Operation(summary = "Get all tickets (paginated)")
    public ResponseEntity<Page<TicketResponse>> getAllTickets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDir) {

        Pageable pageable = PageRequest.of(page, size,
                Sort.by(Sort.Direction.fromString(sortDir), sortBy));
        return ResponseEntity.ok(ticketService.getAllTickets(pageable));
    }

    @GetMapping("/getopentickets")
    @Operation(summary = "Get all open tickets")
    public ResponseEntity<Page<TicketResponse>> getOpenTickets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ticketService.getOpenTickets(pageable));
    }

    @GetMapping("/getticketsbystatus/{status}")
    @Operation(summary = "Get tickets by status")
    public ResponseEntity<Page<TicketResponse>> getTicketsByStatus(
            @PathVariable TicketStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ticketService.getTicketsByStatus(status, pageable));
    }

    @GetMapping("/getmytickets")
    @Operation(summary = "Get my assigned tickets")
    public ResponseEntity<Page<TicketResponse>> getMyTickets(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        if (jwt == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        String userId = jwt.getSubject();
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ticketService.getOpenTicketsByAssignee(userId, pageable));
    }

    @GetMapping("/getmysubmittedtickets")
    @Operation(summary = "Get tickets I submitted")
    public ResponseEntity<Page<TicketResponse>> getMySubmittedTickets(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        if (jwt == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        String userId = jwt.getSubject();
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ticketService.getTicketsByRequester(userId, pageable));
    }

    @GetMapping("/getticketsbyteam/{teamId}")
    @Operation(summary = "Get tickets by team")
    @PreAuthorize("hasAnyRole('HELPDESK_ADMIN', 'IT_ADMIN', 'ASSET_MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<Page<TicketResponse>> getTicketsByTeam(
            @PathVariable String teamId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ticketService.getTicketsByTeam(teamId, pageable));
    }

    @GetMapping("/byclient")
    @Operation(summary = "Get tickets by SuperOps client ID")
    public ResponseEntity<Page<TicketResponse>> getTicketsByClient(
            @RequestParam String superOpsClientId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ticketService.getTicketsByClient(superOpsClientId, pageable));
    }

    @GetMapping("/getunassignedtickets")
    @Operation(summary = "Get unassigned tickets")
    public ResponseEntity<Page<TicketResponse>> getUnassignedTickets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ticketService.getUnassignedTickets(pageable));
    }

    @GetMapping("/getoverduetickets")
    @Operation(summary = "Get overdue tickets")
    public ResponseEntity<Page<TicketResponse>> getOverdueTickets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "slaResolutionDeadline"));
        return ResponseEntity.ok(ticketService.getOverdueTickets(pageable));
    }

    @GetMapping("/getslabreachedtickets")
    @Operation(summary = "Get SLA breached tickets")
    public ResponseEntity<Page<TicketResponse>> getSlaBreachedTickets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ticketService.getSlaBreachedTickets(pageable));
    }

    @GetMapping("/search")
    @Operation(summary = "Search tickets")
    public ResponseEntity<Page<TicketResponse>> searchTickets(
            @RequestParam String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ticketService.searchTickets(q, pageable));
    }

    @GetMapping("/getstats")
    @Operation(summary = "Get ticket statistics")
    public ResponseEntity<TicketStatsResponse> getStats() {
        return ResponseEntity.ok(ticketService.getStats());
    }

    @GetMapping("/tickets/stats/count")
    @Operation(summary = "Get total tickets count")
    public ResponseEntity<Long> getTotalTicketsCount() {
        return ResponseEntity.ok(ticketService.getTotalTicketsCount());
    }

    @GetMapping("/tickets/stats/by-status")
    @Operation(summary = "Get ticket counts by status")
    public ResponseEntity<Map<String, Long>> getTicketsByStatus() {
        return ResponseEntity.ok(ticketService.getTicketsByStatusCount());
    }

    @GetMapping("/tickets/stats/by-priority")
    @Operation(summary = "Get ticket counts by priority")
    public ResponseEntity<Map<String, Long>> getTicketsByPriority() {
        return ResponseEntity.ok(ticketService.getTicketsByPriorityCount());
    }

    @GetMapping("/tickets/stats/by-category")
    @Operation(summary = "Get ticket counts by category")
    public ResponseEntity<Map<String, Long>> getTicketsByCategory() {
        return ResponseEntity.ok(ticketService.getTicketsByCategoryCount());
    }

    @GetMapping("/tickets/stats/created-today")
    @Operation(summary = "Get count of tickets created today")
    public ResponseEntity<Long> getTicketsCreatedToday() {
        return ResponseEntity.ok(ticketService.getTicketsCreatedTodayCount());
    }

    @GetMapping("/tickets/stats/resolved-this-week")
    @Operation(summary = "Get count of tickets resolved this week")
    public ResponseEntity<Long> getTicketsResolvedThisWeek() {
        return ResponseEntity.ok(ticketService.getTicketsResolvedThisWeek());
    }

    @PostMapping("/{id}/compliance")
    @Operation(summary = "File compliance violation for a ticket")
    public ResponseEntity<TicketResponse> fileComplianceViolation(
            @PathVariable UUID id,
            @RequestParam String reason,
            @RequestParam(required = false) String violationType,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt != null ? jwt.getSubject() : "system";
        String userName = jwt != null ? jwt.getClaimAsString("name") : "System";

        return ResponseEntity.ok(ticketService.fileComplianceViolation(id, reason, violationType, userId, userName));
    }

    @GetMapping("/compliance")
    @Operation(summary = "List compliance-flagged tickets")
    public ResponseEntity<Page<TicketResponse>> getComplianceTickets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "false") boolean mine,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = null;
        if (mine) {
            if (jwt == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
            }
            userId = jwt.getSubject();
        }

        return ResponseEntity.ok(ticketService.getComplianceTickets(PageRequest.of(page, size), userId));
    }

    @PutMapping("/{id}/compliance")
    @Operation(summary = "Update compliance violation details")
    public ResponseEntity<TicketResponse> updateComplianceViolation(
            @PathVariable UUID id,
            @RequestParam(required = false) String reason,
            @RequestParam(required = false) String violationType,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt != null ? jwt.getSubject() : "system";
        String userName = jwt != null ? jwt.getClaimAsString("name") : "System";

        return ResponseEntity.ok(ticketService.updateComplianceViolation(id, reason, violationType, userId, userName));
    }

    @DeleteMapping("/{id}/compliance")
    @Operation(summary = "Clear compliance violation")
    public ResponseEntity<TicketResponse> clearComplianceViolation(
            @PathVariable UUID id,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt != null ? jwt.getSubject() : "system";
        String userName = jwt != null ? jwt.getClaimAsString("name") : "System";

        return ResponseEntity.ok(ticketService.clearComplianceViolation(id, userId, userName));
    }

    @GetMapping("/health")
    @Operation(summary = "Health check")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Ticket Service is healthy");
    }

}
