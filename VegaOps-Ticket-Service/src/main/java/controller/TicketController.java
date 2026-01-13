package controller;
import dto.request.*;
import dto.response.*;
import entity.enums.TicketStatus;
import org.springframework.data.web.PageableDefault;
import service.TicketService;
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
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/ticketservice")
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

    @PostMapping("/closeticket/{id}")
    @Operation(summary = "Close ticket")
    public ResponseEntity<TicketResponse> closeTicket(
            @PathVariable UUID id,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt.getSubject();
        String userName = jwt.getClaimAsString("name");

        return ResponseEntity.ok(ticketService.closeTicket(id, userId, userName));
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

        String userId = jwt.getSubject();
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ticketService.getTicketsByRequester(userId, pageable));
    }

    @GetMapping("/getticketsbyteam/{teamId}")
    @Operation(summary = "Get tickets by team")
    public ResponseEntity<Page<TicketResponse>> getTicketsByTeam(
            @PathVariable String teamId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ticketService.getTicketsByTeam(teamId, pageable));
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
    @GetMapping("/health")
    @Operation(summary = "Health check")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Ticket Service is healthy");
    }

}
