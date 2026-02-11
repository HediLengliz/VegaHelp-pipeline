package controller;

import integration.superops.SuperOpsTicketClient;
import dto.SuperOpsTicketListResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import service.TicketService;

import java.util.Map;

@RestController
@RequestMapping("/superops/tickets")
@RequiredArgsConstructor
@Tag(name = "SuperOps Ticket Integration", description = "Endpoints for SuperOps.ai ticket integration")
@Slf4j
public class SuperOpsTicketController {

    private final SuperOpsTicketClient superOpsTicketClient;
    private final TicketService ticketService;

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        boolean enabled = superOpsTicketClient.isEnabled();
        return ResponseEntity.ok(Map.of(
                "enabled", enabled,
                "message", enabled ? "SuperOps Ticket integration active" : "SuperOps Ticket integration disabled"));
    }

    @GetMapping
    @Operation(summary = "Fetch tickets from SuperOps")
    public ResponseEntity<SuperOpsTicketListResponse> getSuperOpsTickets(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize) {
        return ResponseEntity.ok(superOpsTicketClient.getTicketList(page, pageSize));
    }

    @PostMapping("/sync")
    @Operation(summary = "Sync tickets from SuperOps")
    public ResponseEntity<Map<String, Object>> syncTickets(
            @RequestHeader(value = "X-User-Id", defaultValue = "system") String userId,
            @RequestHeader(value = "X-User-Name", defaultValue = "System Sync") String userName) {
        log.info("Triggering ticket sync from SuperOps - User: {}", userName);
        try {
            ticketService.syncWithSuperOps(userId, userName);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Ticket synchronization completed successfully"));
        } catch (Exception e) {
            log.error("Failed to sync tickets: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }
}
