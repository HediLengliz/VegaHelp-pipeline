package com.vegaops.ticketservice.integration.superops;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.ticketservice.integration.superops.dto.*;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * SuperOps GraphQL client for ticket operations.
 *
 * API endpoint : https://api.superops.ai/msp
 * Docs         : https://developer.superops.com/msp
 * Auth headers : Authorization: Bearer {api-key}
 *                CustomerSubDomain: {subdomain}
 */
@Component
@Slf4j
@RequiredArgsConstructor
public class SuperOpsTicketClient {

    @Value("${integration.superops.enabled:false}")
    private boolean enabled;

    @Value("${integration.superops.api-url:https://api.superops.ai/msp}")
    private String apiUrl;

    @Value("${integration.superops.api-key:}")
    private String apiKey;

    @Value("${integration.superops.subdomain:org-212}")
    private String subdomain;

    @Value("${integration.superops.timeout:60}")
    private int timeoutSeconds;

    @Value("${integration.superops.client-id:}")
    private String defaultClientId;

    private WebClient webClient;
    private final ObjectMapper objectMapper;

    @PostConstruct
    public void init() {
        if (enabled && apiKey != null && !apiKey.isBlank()) {
            this.webClient = WebClient.builder()
                    .baseUrl(apiUrl)
                    .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                    .defaultHeader("Authorization", "Bearer " + apiKey)
                    .defaultHeader("CustomerSubDomain", subdomain)
                    .build();
            if (defaultClientId != null && !defaultClientId.isBlank()) {
                log.info("SuperOps ticket client initialized — subdomain: {}, clientId: {}", subdomain, defaultClientId);
            } else {
                log.warn("SuperOps ticket client initialized but SUPEROPS_CLIENT_ID is not set. " +
                         "Ticket creation will fail until a clientId is configured. " +
                         "Call GET /superops/clients to list available clients.");
            }
        } else {
            log.info("SuperOps integration is disabled or API key not set");
        }
    }

    public String getDefaultClientId() {
        return defaultClientId;
    }

    public boolean isEnabled() {
        return enabled && webClient != null;
    }

    // ─── CREATE TICKET ────────────────────────────────────────────────────────
    // Docs mutation: createTicket(input: CreateTicketInput!) : Ticket

    public Optional<SuperOpsCreateTicketResponse> createTicket(SuperOpsCreateTicketInput input) {
        if (!isEnabled()) return Optional.empty();

        // Resolve the clientId to use — prefer the one on the input, fall back to the configured default
        String clientId = (input.getClientId() != null && !input.getClientId().isBlank())
                ? input.getClientId() : defaultClientId;

        if (clientId == null || clientId.isBlank()) {
            log.error("[SuperOps] Cannot create ticket — no clientId configured. " +
                      "Set SUPEROPS_CLIENT_ID env var or call GET /superops/clients to find your client ID.");
            return Optional.empty();
        }

        String mutation = """
                mutation createTicket($input: CreateTicketInput!) {
                    createTicket(input: $input) {
                        ticketId
                        displayId
                        status
                        subject
                    }
                }
                """;

        Map<String, Object> inputMap = new java.util.HashMap<>();
        inputMap.put("subject",  input.getSubject());
        inputMap.put("priority", mapPriorityToSuperOps(input.getPriority()));
        // client is NonNull in SuperOps — required for every ticket
        // ClientIdentifierInput uses accountId (not id)
        inputMap.put("client", Map.of("accountId", clientId));

        // SuperOps ClientUserIdentifierInput requires a userId (not email).
        // We don't resolve VegaOps emails to SuperOps userIds yet, so requester is omitted.

        if (input.getDescription() != null && !input.getDescription().isBlank()) {
            inputMap.put("description", input.getDescription());
        }

        Map<String, Object> variables = Map.of("input", inputMap);

        try {
            String body = postGraphQL(mutation, variables);
            JsonNode root = objectMapper.readTree(body);

            // Log the full response so we can see any errors without hiding them
            log.debug("[SuperOps] createTicket raw response: {}", body);
            checkForErrors(root, body);

            JsonNode data = root.path("data").path("createTicket");
            if (data.isMissingNode() || data.isNull()) {
                log.warn("[SuperOps] createTicket returned no data. Full body: {}", body);
                return Optional.empty();
            }

            SuperOpsCreateTicketResponse resp = new SuperOpsCreateTicketResponse();
            resp.setId(data.path("ticketId").asText(null));
            resp.setTicketNumber(data.path("displayId").asText(null));
            resp.setStatus(data.path("status").asText(null));

            log.info("[SuperOps] Ticket created — ticketId={} displayId={}", resp.getId(), resp.getTicketNumber());
            return Optional.of(resp);

        } catch (Exception e) {
            log.error("[SuperOps] createTicket failed: {}", e.getMessage(), e);
            return Optional.empty();
        }
    }

    // ─── UPDATE TICKET STATUS ─────────────────────────────────────────────────
    // Docs mutation: updateTicket(input: UpdateTicketInput!) : Ticket

    public boolean updateTicketStatus(String superOpsTicketId, String vegaOpsStatus, String resolution) {
        if (!isEnabled() || superOpsTicketId == null) return false;

        String superOpsStatus = mapStatusToSuperOps(vegaOpsStatus);

        Map<String, Object> inputMap = new java.util.HashMap<>();
        inputMap.put("ticketId", superOpsTicketId);
        inputMap.put("status",   superOpsStatus);
        if (resolution != null && !resolution.isBlank()) {
            inputMap.put("resolution", resolution);
        }

        return executeUpdateMutation(superOpsTicketId, inputMap, "status=" + superOpsStatus);
    }

    // ─── UPDATE TICKET FIELDS ─────────────────────────────────────────────────
    // Pushes subject/priority/description changes to SuperOps without touching status.

    public boolean updateTicketFields(String superOpsTicketId, String subject, String vegaOpsPriority, String description) {
        if (!isEnabled() || superOpsTicketId == null) return false;

        Map<String, Object> inputMap = new java.util.HashMap<>();
        inputMap.put("ticketId", superOpsTicketId);
        if (subject != null && !subject.isBlank())        inputMap.put("subject",   subject);
        if (vegaOpsPriority != null)                      inputMap.put("priority",  mapPriorityToSuperOps(vegaOpsPriority));
        if (description != null && !description.isBlank()) inputMap.put("description", description);

        if (inputMap.size() <= 1) return true; // nothing to push besides ticketId

        return executeUpdateMutation(superOpsTicketId, inputMap, "fields update");
    }

    // ─── SHARED UPDATE MUTATION ───────────────────────────────────────────────

    private boolean executeUpdateMutation(String superOpsTicketId, Map<String, Object> inputMap, String logLabel) {
        String mutation = """
                mutation updateTicket($input: UpdateTicketInput!) {
                    updateTicket(input: $input) {
                        ticketId
                        displayId
                        status
                        updatedTime
                    }
                }
                """;

        Map<String, Object> variables = Map.of("input", inputMap);

        try {
            String body = postGraphQL(mutation, variables);
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            log.info("[SuperOps] Ticket {} updated ({})", superOpsTicketId, logLabel);
            return true;

        } catch (Exception e) {
            log.error("[SuperOps] updateTicket failed for {} ({}): {}", superOpsTicketId, logLabel, e.getMessage());
            return false;
        }
    }

    // ─── ADD PUBLIC REPLY (visible to requester) ──────────────────────────────
    // Docs mutation: createTicketConversation(input: CreateTicketConversationInput!) : TicketConversation

    public boolean addConversation(String superOpsTicketId, String content) {
        if (!isEnabled() || superOpsTicketId == null) return false;

        String mutation = """
                mutation createTicketConversation($input: CreateTicketConversationInput!) {
                    createTicketConversation(input: $input) {
                        conversationId
                        content
                    }
                }
                """;

        Map<String, Object> inputMap = Map.of(
                "ticketId", superOpsTicketId,
                "content",  content
        );

        try {
            String body = postGraphQL(mutation, Map.of("input", inputMap));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            log.info("[SuperOps] Public reply added to ticket: {}", superOpsTicketId);
            return true;

        } catch (Exception e) {
            log.error("[SuperOps] createTicketConversation failed for {}: {}", superOpsTicketId, e.getMessage());
            return false;
        }
    }

    // ─── ADD INTERNAL NOTE (only techs see this) ──────────────────────────────
    // Docs mutation: createTicketNote(input: CreateTicketNoteInput!) : Note

    public boolean addNote(String superOpsTicketId, String content) {
        if (!isEnabled() || superOpsTicketId == null) return false;

        String mutation = """
                mutation createTicketNote($input: CreateTicketNoteInput!) {
                    createTicketNote(input: $input) {
                        noteId
                        content
                    }
                }
                """;

        Map<String, Object> inputMap = Map.of(
                "ticketId", superOpsTicketId,
                "content",  content
        );

        try {
            String body = postGraphQL(mutation, Map.of("input", inputMap));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            log.info("[SuperOps] Internal note added to ticket: {}", superOpsTicketId);
            return true;

        } catch (Exception e) {
            log.error("[SuperOps] createTicketNote failed for {}: {}", superOpsTicketId, e.getMessage());
            return false;
        }
    }

    /**
     * Routes a comment to the right SuperOps endpoint based on visibility.
     * isPublic=true  → createTicketConversation (requester can see it)
     * isPublic=false → createTicketNote         (internal, techs only)
     */
    public boolean addComment(String superOpsTicketId, String content, boolean isPublic) {
        return isPublic
                ? addConversation(superOpsTicketId, content)
                : addNote(superOpsTicketId, content);
    }

    // ─── GET TICKET LIST (for pull sync) ─────────────────────────────────────
    // Docs query: getTicketList(input: ListInfoInput!) : TicketList

    public List<SuperOpsTicket> getRecentTickets(int pageNo, int pageSize) {
        if (!isEnabled()) return List.of();

        // requester and technician are JSON leaf types — no subselection allowed
        // description is not a direct field on Ticket — omitted
        // listInfo: only totalCount is confirmed valid
        String query = """
                query getTicketList($input: ListInfoInput!) {
                    getTicketList(input: $input) {
                        tickets {
                            ticketId
                            displayId
                            subject
                            status
                            priority
                            category
                            resolutionCode
                            createdTime
                            updatedTime
                            requester
                            technician
                        }
                        listInfo {
                            totalCount
                        }
                    }
                }
                """;

        Map<String, Object> inputMap = Map.of("pageSize", pageSize);

        try {
            String body = postGraphQL(query, Map.of("input", inputMap));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            JsonNode ticketsNode = root.path("data").path("getTicketList").path("tickets");
            if (!ticketsNode.isArray()) return List.of();

            List<SuperOpsTicket> tickets = new ArrayList<>();
            for (JsonNode node : ticketsNode) {
                tickets.add(objectMapper.treeToValue(node, SuperOpsTicket.class));
            }

            log.info("[SuperOps] Pulled {} tickets from SuperOps", tickets.size());
            return tickets;

        } catch (Exception e) {
            log.error("[SuperOps] getTicketList failed: {}", e.getMessage());
            return List.of();
        }
    }

    // ─── GET CLIENTS (MSP client list) ───────────────────────────────────────
    // Docs query: getClientList(input: ListInfoInput!) : ClientList
    // Use this to discover your clientId for SUPEROPS_CLIENT_ID config.

    public List<Map<String, String>> getClients(int pageSize) {
        if (!isEnabled()) return List.of();

        String query = """
                query getClientList($input: ListInfoInput!) {
                    getClientList(input: $input) {
                        clients {
                            accountId
                            name
                            status
                        }
                        listInfo {
                            totalCount
                        }
                    }
                }
                """;

        Map<String, Object> inputMap = Map.of("pageSize", pageSize);

        try {
            String body = postGraphQL(query, Map.of("input", inputMap));
            JsonNode root = objectMapper.readTree(body);
            log.debug("[SuperOps] getClientList raw response: {}", body);
            checkForErrors(root, body);

            JsonNode clientsNode = root.path("data").path("getClientList").path("clients");
            if (!clientsNode.isArray()) {
                log.warn("[SuperOps] getClientList returned no clients array. Body: {}", body);
                return List.of();
            }

            List<Map<String, String>> result = new ArrayList<>();
            for (JsonNode node : clientsNode) {
                Map<String, String> client = new java.util.HashMap<>();
                client.put("clientId",   node.path("accountId").asText(null));
                client.put("clientName", node.path("name").asText(null));
                client.put("status",     node.path("status").asText(null));
                result.add(client);
            }

            log.info("[SuperOps] Retrieved {} clients", result.size());
            return result;

        } catch (Exception e) {
            log.error("[SuperOps] getClientList failed: {}", e.getMessage());
            return List.of();
        }
    }

    // ─── GET SINGLE TICKET ────────────────────────────────────────────────────
    // Docs query: getTicket(input: TicketIdentifierInput!) : Ticket

    public Optional<SuperOpsTicket> getTicket(String superOpsTicketId) {
        if (!isEnabled() || superOpsTicketId == null) return Optional.empty();

        String query = """
                query getTicket($input: TicketIdentifierInput!) {
                    getTicket(input: $input) {
                        ticketId
                        displayId
                        subject
                        status
                        priority
                        category
                        resolutionCode
                        createdTime
                        updatedTime
                        requester
                        technician
                    }
                }
                """;

        try {
            String body = postGraphQL(query, Map.of("input", Map.of("ticketId", superOpsTicketId)));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            JsonNode data = root.path("data").path("getTicket");
            if (data.isMissingNode() || data.isNull()) return Optional.empty();

            return Optional.of(objectMapper.treeToValue(data, SuperOpsTicket.class));

        } catch (Exception e) {
            log.error("[SuperOps] getTicket failed for {}: {}", superOpsTicketId, e.getMessage());
            return Optional.empty();
        }
    }

    // ─── INTERNAL HELPERS ─────────────────────────────────────────────────────

    private String postGraphQL(String query, Map<String, Object> variables) {
        Map<String, Object> body = Map.of(
                "query",     query,
                "variables", variables
        );

        return webClient.post()
                .bodyValue(body)
                .retrieve()
                .bodyToMono(String.class)
                .timeout(Duration.ofSeconds(timeoutSeconds))
                .block();
    }

    private void checkForErrors(JsonNode root, String rawBody) {
        JsonNode errors = root.path("errors");
        if (errors.isArray() && !errors.isEmpty()) {
            String msg = errors.get(0).path("message").asText("Unknown GraphQL error");
            // Log at ERROR so it's visible; include full body for diagnosis
            log.error("[SuperOps] GraphQL error: {} | Full body: {}", msg, rawBody);
        }
    }

    /**
     * VegaOps TicketStatus → SuperOps status string
     * (verify exact values in your SuperOps account Settings → Ticket Status)
     */
    private String mapStatusToSuperOps(String vegaOpsStatus) {
        if (vegaOpsStatus == null) return "Open";
        return switch (vegaOpsStatus.toUpperCase()) {
            case "NEW"            -> "Open";
            case "OPEN"           -> "Open";
            case "IN_PROGRESS"    -> "In Progress";
            case "PENDING_USER"   -> "On Hold";
            case "PENDING_VENDOR" -> "On Hold";
            case "ON_HOLD"        -> "On Hold";
            case "RESOLVED"       -> "Resolved";
            case "CLOSED"         -> "Closed";
            case "CANCELLED"      -> "Closed";
            default               -> "Open";
        };
    }

    /**
     * VegaOps TicketPriority → SuperOps priority string
     */
    private String mapPriorityToSuperOps(String vegaOpsPriority) {
        if (vegaOpsPriority == null) return "Medium";
        return switch (vegaOpsPriority.toUpperCase()) {
            case "LOW"      -> "Low";
            case "MEDIUM"   -> "Medium";
            case "HIGH"     -> "High";
            case "CRITICAL" -> "Urgent";
            default         -> "Medium";
        };
    }
}
