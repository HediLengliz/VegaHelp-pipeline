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
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

/**
 * SuperOps GraphQL client for ticket operations.
 *
 * API endpoint : https://api.superops.ai/msp
 * Docs : https://developer.superops.com/msp
 * Auth headers : Authorization: Bearer {api-key}
 * CustomerSubDomain: {subdomain}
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

    // ─── CIRCUIT BREAKER ──────────────────────────────────────────────────────
    // CLOSED → OPEN after 3 consecutive failures → HALF_OPEN after 30s → CLOSED on
    // success
    private enum CircuitState {
        CLOSED, OPEN, HALF_OPEN
    }

    private final AtomicReference<CircuitState> circuitState = new AtomicReference<>(CircuitState.CLOSED);
    private final AtomicInteger failureCount = new AtomicInteger(0);
    private final AtomicReference<LocalDateTime> openedAt = new AtomicReference<>();
    private static final int FAILURE_THRESHOLD = 3;
    private static final int RECOVERY_SECONDS = 30;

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
                log.info("SuperOps ticket client initialized — subdomain: {}, clientId: {}", subdomain,
                        defaultClientId);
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

    /** Returns true when the circuit is OPEN (SuperOps API is considered down). */
    public boolean isCircuitOpen() {
        CircuitState state = circuitState.get();
        if (state == CircuitState.OPEN) {
            // Auto-transition to HALF_OPEN after recovery window
            if (LocalDateTime.now().isAfter(openedAt.get().plusSeconds(RECOVERY_SECONDS))) {
                circuitState.compareAndSet(CircuitState.OPEN, CircuitState.HALF_OPEN);
                log.info("[SuperOps] Circuit → HALF_OPEN: trying one probe request");
                return false;
            }
            return true;
        }
        return false;
    }

    /** Call after every successful API response. */
    private void recordSuccess() {
        CircuitState prev = circuitState.getAndSet(CircuitState.CLOSED);
        failureCount.set(0);
        if (prev != CircuitState.CLOSED) {
            log.info("[SuperOps] Circuit → CLOSED: API is responding normally");
        }
    }

    /** Call after every failed API call. */
    private void recordFailure() {
        int failures = failureCount.incrementAndGet();
        if (failures >= FAILURE_THRESHOLD && circuitState.get() == CircuitState.CLOSED) {
            circuitState.set(CircuitState.OPEN);
            openedAt.set(LocalDateTime.now());
            log.error("[SuperOps] Circuit → OPEN after {} consecutive failures. Pausing for {}s.",
                    failures, RECOVERY_SECONDS);
        }
    }

    // ─── CREATE TICKET ────────────────────────────────────────────────────────
    // Docs mutation: createTicket(input: CreateTicketInput!) : Ticket

    public Optional<SuperOpsCreateTicketResponse> createTicket(SuperOpsCreateTicketInput input) {
        if (!isEnabled())
            return Optional.empty();

        // Resolve the clientId: prefer per-ticket value, then fall back to global
        // default
        String clientId = (input.getClientId() != null && !input.getClientId().isBlank())
                ? input.getClientId()
                : defaultClientId;

        if (clientId == null || clientId.isBlank()) {
            log.warn(
                    "[SuperOps] Skipping ticket push — no superOpsClientId on ticket and SUPEROPS_CLIENT_ID not set. " +
                            "Select a SuperOps client when creating the ticket.");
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
        inputMap.put("subject", input.getSubject());
        inputMap.put("priority", mapPriorityToSuperOps(input.getPriority()));
        inputMap.put("source", input.getSource() != null ? input.getSource() : "FORM");
        inputMap.put("requestType", input.getRequestType() != null ? input.getRequestType() : "incident");
        // client is NonNull in SuperOps — required for every ticket
        inputMap.put("client", Map.of("accountId", clientId));

        // requester: SuperOps ClientUserIdentifierInput requires {userId} (not email).
        // Pass superOpsRequesterId if explicitly provided (resolved from client user
        // lookup).
        if (input.getSuperOpsRequesterId() != null && !input.getSuperOpsRequesterId().isBlank()) {
            inputMap.put("requester", Map.of("userId", input.getSuperOpsRequesterId()));
        }

        // technician: SuperOps TechnicianIdentifierInput requires {userId}.
        // Pass superOpsTechnicianId if explicitly provided (resolved from technician
        // list).
        if (input.getSuperOpsTechnicianId() != null && !input.getSuperOpsTechnicianId().isBlank()) {
            inputMap.put("technician", Map.of("userId", input.getSuperOpsTechnicianId()));
        }

        // description is not a field in SuperOps CreateTicketInput — omitted

        Map<String, Object> variables = Map.of("input", inputMap);

        try {
            log.info("[SuperOps] createTicket input: {}", objectMapper.writeValueAsString(inputMap));
            String body = postGraphQL(mutation, variables);
            JsonNode root = objectMapper.readTree(body);

            // Log the full response so we can see any errors without hiding them
            log.info("[SuperOps] createTicket raw response: {}", body);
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

        } catch (Throwable e) {
            log.error("[SuperOps] createTicket failed: {}", e.getMessage(), e);
            return Optional.empty();
        }
    }

    // ─── UPDATE TICKET STATUS ─────────────────────────────────────────────────
    // Docs mutation: updateTicket(input: UpdateTicketInput!) : Ticket

    public boolean updateTicketStatus(String superOpsTicketId, String vegaOpsStatus, String resolution) {
        if (!isEnabled() || superOpsTicketId == null)
            return false;

        String superOpsStatus = mapStatusToSuperOps(vegaOpsStatus);

        Map<String, Object> inputMap = new java.util.HashMap<>();
        inputMap.put("ticketId", superOpsTicketId);
        inputMap.put("status", superOpsStatus);
        if (resolution != null && !resolution.isBlank()) {
            inputMap.put("resolution", resolution);
        }

        return executeUpdateMutation(superOpsTicketId, inputMap, "status=" + superOpsStatus);
    }

    // ─── UPDATE TICKET FIELDS ─────────────────────────────────────────────────
    // Pushes subject/priority/description changes to SuperOps without touching
    // status.

    public boolean updateTicketFields(String superOpsTicketId, String subject, String vegaOpsPriority,
            String description) {
        if (!isEnabled() || superOpsTicketId == null)
            return false;

        Map<String, Object> inputMap = new java.util.HashMap<>();
        inputMap.put("ticketId", superOpsTicketId);
        if (subject != null && !subject.isBlank())
            inputMap.put("subject", subject);
        if (vegaOpsPriority != null)
            inputMap.put("priority", mapPriorityToSuperOps(vegaOpsPriority));
        // description is NOT a field in SuperOps UpdateTicketInput — omitted

        if (inputMap.size() <= 1)
            return true; // nothing to push besides ticketId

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

        } catch (Throwable e) {
            log.error("[SuperOps] updateTicket failed for {} ({}): {}", superOpsTicketId, logLabel, e.getMessage());
            return false;
        }
    }

    // ─── ADD PUBLIC REPLY (visible to requester) ──────────────────────────────
    // Docs mutation: createTicketConversation(input:
    // CreateTicketConversationInput!) : TicketConversation

    public boolean addConversation(String superOpsTicketId, String content) {
        if (!isEnabled() || superOpsTicketId == null)
            return false;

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
                "content", content);

        try {
            String body = postGraphQL(mutation, Map.of("input", inputMap));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            log.info("[SuperOps] Public reply added to ticket: {}", superOpsTicketId);
            return true;

        } catch (Throwable e) {
            log.error("[SuperOps] createTicketConversation failed for {}: {}", superOpsTicketId, e.getMessage());
            return false;
        }
    }

    // ─── ADD INTERNAL NOTE (only techs see this) ──────────────────────────────
    // Docs mutation: createTicketNote(input: CreateTicketNoteInput!) : Note

    public boolean addNote(String superOpsTicketId, String content) {
        if (!isEnabled() || superOpsTicketId == null)
            return false;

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
                "content", content);

        try {
            String body = postGraphQL(mutation, Map.of("input", inputMap));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            log.info("[SuperOps] Internal note added to ticket: {}", superOpsTicketId);
            return true;

        } catch (Throwable e) {
            log.error("[SuperOps] createTicketNote failed for {}: {}", superOpsTicketId, e.getMessage());
            return false;
        }
    }

    /**
     * Routes a comment to the right SuperOps endpoint based on visibility.
     * isPublic=true → createTicketConversation (requester can see it)
     * isPublic=false → createTicketNote (internal, techs only)
     */
    public boolean addComment(String superOpsTicketId, String content, boolean isPublic) {
        return isPublic
                ? addConversation(superOpsTicketId, content)
                : addNote(superOpsTicketId, content);
    }

    // ─── GET TICKET LIST (for pull sync) ─────────────────────────────────────
    // Docs query: getTicketList(input: ListInfoInput!) : TicketList

    /**
     * Fetches the 100 most recently updated tickets from SuperOps.
     * Uses sort: [{ attribute: "updatedTime", order: "DESC" }] so the scheduler
     * always sees the latest changes regardless of total ticket count.
     * API hard-cap is 100 tickets per request; use page parameter for pagination.
     *
     * ListInfoInput valid fields: pageSize, page, sort ([SortInput]), condition
     * (RuleConditionInput)
     * INVALID fields (ValidationError if used): sortBy, sortOrder, pageNo
     */
    public List<SuperOpsTicket> getAllTickets() {
        return getTicketPage(0, 100);
    }

    /**
     * Fetches ALL tickets from SuperOps using pagination.
     * Loops through every page (100 per page) until all tickets are retrieved.
     * Used by the 7-hour full sync to ensure nothing is missed.
     * Safety cap: 1000 pages = 100,000 tickets.
     */
    public List<SuperOpsTicket> getAllTicketsPaginated() {
        if (!isEnabled()) return List.of();

        List<SuperOpsTicket> all = new ArrayList<>();
        int page = 0;
        int pageSize = 100;
        boolean hasMore = true;

        while (hasMore) {
            List<SuperOpsTicket> batch = getTicketPage(page, pageSize);
            if (batch.isEmpty()) break;
            all.addAll(batch);
            hasMore = batch.size() == pageSize; // if we got a full page, there might be more
            page++;

            if (page % 100 == 0) {
                log.info("[SuperOps] getAllTicketsPaginated progress: {} tickets across {} pages", all.size(), page);
            }

            if (page > 1000) { // safety cap: 100,000 tickets
                log.warn("[SuperOps] getAllTicketsPaginated hit safety cap at page {}", page);
                break;
            }
        }

        log.info("[SuperOps] getAllTicketsPaginated fetched {} tickets across {} pages", all.size(), page);
        return all;
    }

    public List<SuperOpsTicket> getTicketPage(int page, int pageSize) {
        if (!isEnabled())
            return List.of();

        // KNOWN INVALID FIELDS on Ticket type (cause full query to silently return
        // empty):
        // - source : not on Ticket type
        // KNOWN VALID LEAF SCALARS on Ticket type (no subselection):
        // - requester, technician
        String query = """
                query getTicketList($input: ListInfoInput!) {
                    getTicketList(input: $input) {
                        tickets {
                            ticketId
                            displayId
                            subject
                            ticketType
                            status
                            priority
                            category
                            resolutionCode
                            createdTime
                            updatedTime
                            requester
                            technician
                            client
                            site
                            sla
                            firstResponseDueTime
                            firstResponseTime
                            firstResponseViolated
                            resolutionDueTime
                            resolutionTime
                            resolutionViolated
                        }
                        listInfo {
                            totalCount
                        }
                    }
                }
                """;

        Map<String, Object> inputMap = new java.util.HashMap<>();
        inputMap.put("pageSize", Math.min(pageSize, 100)); // API hard-cap is 100
        inputMap.put("page", page);
        inputMap.put("sort", List.of(Map.of("attribute", "updatedTime", "order", "DESC")));

        try {
            String body = postGraphQL(query, Map.of("input", inputMap));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            JsonNode ticketsNode = root.path("data").path("getTicketList").path("tickets");
            if (!ticketsNode.isArray()) {
                log.warn("[SuperOps] getTicketList returned no tickets array. Body: {}", body);
                return List.of();
            }

            List<SuperOpsTicket> tickets = new ArrayList<>();
            for (JsonNode node : ticketsNode) {
                SuperOpsTicket t = objectMapper.treeToValue(node, SuperOpsTicket.class);
                log.debug("[SuperOps] fetched ticketId={} displayId={} status={} updatedTime={}",
                        t.getTicketId(), t.getDisplayId(), t.getStatus(), t.getUpdatedTime());
                tickets.add(t);
            }

            log.info("[SuperOps] Fetched {} tickets", tickets.size());
            return tickets;

        } catch (Throwable e) {
            log.error("[SuperOps] getTicketList failed: {}", e.getMessage(), e);
            return List.of();
        }
    }

    /**
     * Raw debug for client users — tries both accountId and clientId input field
     * names.
     */
    public String getRawClientUsersResponse() {
        if (!isEnabled())
            return "{\"error\":\"SuperOps integration disabled\"}";

        // Try with accountId (SuperOps uses accountId for client identification
        // everywhere)
        String queryAccountId = """
                query getClientUserList($input: GetClientUserListInput!) {
                    getClientUserList(input: $input) {
                        users {
                            userId
                            firstName
                            lastName
                            email
                        }
                        listInfo { totalCount }
                    }
                }
                """;
        try {
            Map<String, Object> inputMap = new java.util.HashMap<>();
            if (defaultClientId != null && !defaultClientId.isBlank()) {
                inputMap.put("accountId", defaultClientId);
            }
            log.info("[SuperOps] debug/users trying accountId + users field");
            String result = postGraphQL(queryAccountId, Map.of("input", inputMap));
            log.info("[SuperOps] debug/users accountId+users response: {}", result);
            return result;
        } catch (Throwable e) {
            return "{\"error\":\"" + e.getMessage() + "\"}";
        }
    }

    /** Raw debug — returns exactly what SuperOps sends (no filtering). */
    public String getRawTicketListResponse() {
        if (!isEnabled())
            return "{\"error\":\"SuperOps integration disabled\"}";
        String query = """
                query getTicketList($input: ListInfoInput!) {
                    getTicketList(input: $input) {
                        tickets {
                            ticketId
                            displayId
                            subject
                            status
                            priority
                            updatedTime
                            createdTime
                        }
                        listInfo { totalCount }
                    }
                }
                """;
        try {
            return postGraphQL(query, Map.of("input", Map.of("pageSize", 5)));
        } catch (Throwable e) {
            return "{\"error\":\"" + e.getMessage() + "\"}";
        }
    }

    // ─── GET CLIENTS (MSP client list) ───────────────────────────────────────
    // Docs query: getClientList(input: ListInfoInput!) : ClientList
    // Use this to discover your clientId for SUPEROPS_CLIENT_ID config.

    public List<Map<String, String>> getClients(int pageSize) {
        return getClientsPage(pageSize, 0);
    }

    /** Fetches a single page of clients. */
    private List<Map<String, String>> getClientsPage(int pageSize, int page) {
        if (!isEnabled())
            return List.of();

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

        Map<String, Object> inputMap = new java.util.HashMap<>();
        inputMap.put("pageSize", Math.min(pageSize, 100));
        inputMap.put("page", page);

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
                client.put("clientId", node.path("accountId").asText(null));
                client.put("clientName", node.path("name").asText(null));
                client.put("status", node.path("status").asText(null));
                result.add(client);
            }

            log.info("[SuperOps] Retrieved {} clients (page {})", result.size(), page);
            return result;

        } catch (Throwable e) {
            log.error("[SuperOps] getClientList failed: {}", e.getMessage());
            return List.of();
        }
    }

    /**
     * Fetches ALL clients from SuperOps using pagination.
     * Loops through every page (100 per page) until all clients are retrieved.
     */
    public List<Map<String, String>> getAllClientsPaginated() {
        if (!isEnabled()) return List.of();

        List<Map<String, String>> all = new ArrayList<>();
        int page = 0;
        boolean hasMore = true;

        while (hasMore) {
            List<Map<String, String>> batch = getClientsPage(100, page);
            if (batch.isEmpty()) break;
            all.addAll(batch);
            hasMore = batch.size() == 100;
            page++;
            if (page > 100) break; // safety cap: 10,000 clients
        }

        log.info("[SuperOps] getAllClientsPaginated fetched {} clients across {} pages", all.size(), page);
        return all;
    }

    // ─── GET CLIENT USERS (requesters) ───────────────────────────────────────
    // SuperOps uses ListInfoInput (same as all other list queries).
    // The result field is "users", not "clientUsers".
    // Client filtering is NOT supported via ListInfoInput — fetches all users.

    public List<Map<String, String>> getClientUsers(String clientId, int pageSize) {
        return getAllClientUsers(clientId);
    }

    public List<Map<String, String>> getAllClientUsers(String clientId) {
        return getClientUsersPage(clientId, 0);
    }

    /** Fetches a single page of client users (requesters). */
    private List<Map<String, String>> getClientUsersPage(String clientId, int page) {
        if (!isEnabled())
            return List.of();

        String query = """
                query getClientUserList($input: GetClientUserListInput!) {
                    getClientUserList(input: $input) {
                        userList {
                            userId
                            firstName
                            lastName
                            email
                        }
                        listInfo {
                            totalCount
                        }
                    }
                }
                """;

        String resolvedClientId = (clientId != null && !clientId.isBlank()) ? clientId : defaultClientId;
        Map<String, Object> inputMap = new java.util.HashMap<>();
        if (resolvedClientId != null && !resolvedClientId.isBlank()) {
            inputMap.put("clientId", resolvedClientId);
        }
        inputMap.put("listInfo", Map.of("pageSize", 100, "page", page));

        try {
            String body = postGraphQL(query, Map.of("input", inputMap));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            JsonNode usersNode = root.path("data").path("getClientUserList").path("userList");
            if (!usersNode.isArray()) {
                log.warn("[SuperOps] getClientUserList returned no userList array. Body: {}", body);
                return List.of();
            }

            List<Map<String, String>> result = new ArrayList<>();
            for (JsonNode node : usersNode) {
                Map<String, String> user = new java.util.HashMap<>();
                user.put("userId", node.path("userId").asText(null));
                user.put("firstName", node.path("firstName").asText(null));
                user.put("lastName", node.path("lastName").asText(null));
                user.put("email", node.path("email").asText(null));
                result.add(user);
            }

            log.info("[SuperOps] Retrieved {} client users (page {})", result.size(), page);
            return result;

        } catch (Throwable e) {
            log.error("[SuperOps] getClientUserList failed: {}", e.getMessage());
            return List.of();
        }
    }

    /**
     * Fetches ALL requesters for a client using pagination.
     * Loops through every page (100 per page) until all are retrieved.
     */
    public List<Map<String, String>> getAllClientUsersPaginated(String clientId) {
        if (!isEnabled()) return List.of();

        List<Map<String, String>> all = new ArrayList<>();
        int page = 0;
        boolean hasMore = true;

        while (hasMore) {
            List<Map<String, String>> batch = getClientUsersPage(clientId, page);
            if (batch.isEmpty()) break;
            all.addAll(batch);
            hasMore = batch.size() == 100;
            page++;
            if (page > 50) break; // safety cap: 5,000 users per client
        }

        log.info("[SuperOps] getAllClientUsersPaginated fetched {} users for client {} across {} pages",
                all.size(), clientId, page);
        return all;
    }

    // ─── GET TECHNICIANS (MSP staff / IT support users) ──────────────────────
    // Docs query: getTechnicianList(input: ListInfoInput!) : TechnicianList

    public List<Map<String, String>> getTechnicians(int pageSize) {
        return getTechniciansPage(pageSize, 0);
    }

    /** Fetches a single page of technicians. */
    private List<Map<String, String>> getTechniciansPage(int pageSize, int page) {
        if (!isEnabled())
            return List.of();

        String query = """
                query getTechnicianList($input: ListInfoInput!) {
                    getTechnicianList(input: $input) {
                        technicians {
                            userId
                            firstName
                            lastName
                            email
                        }
                        listInfo {
                            totalCount
                        }
                    }
                }
                """;

        Map<String, Object> inputMap = new java.util.HashMap<>();
        inputMap.put("pageSize", Math.min(pageSize, 100));
        inputMap.put("page", page);

        try {
            String body = postGraphQL(query, Map.of("input", inputMap));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            JsonNode techsNode = root.path("data").path("getTechnicianList").path("technicians");
            if (!techsNode.isArray()) {
                log.warn("[SuperOps] getTechnicianList returned no technicians array. Body: {}", body);
                return List.of();
            }

            List<Map<String, String>> result = new ArrayList<>();
            for (JsonNode node : techsNode) {
                Map<String, String> tech = new java.util.HashMap<>();
                tech.put("userId", node.path("userId").asText(null));
                tech.put("firstName", node.path("firstName").asText(null));
                tech.put("lastName", node.path("lastName").asText(null));
                tech.put("email", node.path("email").asText(null));
                result.add(tech);
            }

            log.info("[SuperOps] Retrieved {} technicians (page {})", result.size(), page);
            return result;

        } catch (Throwable e) {
            log.error("[SuperOps] getTechnicianList failed: {}", e.getMessage());
            return List.of();
        }
    }

    /**
     * Fetches ALL technicians from SuperOps using pagination.
     * Loops through every page (100 per page) until all are retrieved.
     */
    public List<Map<String, String>> getAllTechniciansPaginated() {
        if (!isEnabled()) return List.of();

        List<Map<String, String>> all = new ArrayList<>();
        int page = 0;
        boolean hasMore = true;

        while (hasMore) {
            List<Map<String, String>> batch = getTechniciansPage(100, page);
            if (batch.isEmpty()) break;
            all.addAll(batch);
            hasMore = batch.size() == 100;
            page++;
            if (page > 50) break; // safety cap: 5,000 technicians
        }

        log.info("[SuperOps] getAllTechniciansPaginated fetched {} technicians across {} pages", all.size(), page);
        return all;
    }

    // ─── GET SINGLE TICKET ────────────────────────────────────────────────────
    // Docs query: getTicket(input: TicketIdentifierInput!) : Ticket

    public Optional<SuperOpsTicket> getTicket(String superOpsTicketId) {
        if (!isEnabled() || superOpsTicketId == null)
            return Optional.empty();

        String query = """
                query getTicket($input: TicketIdentifierInput!) {
                    getTicket(input: $input) {
                        ticketId
                        displayId
                        subject
                        ticketType
                        status
                        priority
                        category
                        resolutionCode
                        createdTime
                        updatedTime
                        requester
                        technician
                        client
                        site
                        sla
                        firstResponseDueTime
                        firstResponseTime
                        firstResponseViolated
                        resolutionDueTime
                        resolutionTime
                        resolutionViolated
                    }
                }
                """;

        try {
            String body = postGraphQL(query, Map.of("input", Map.of("ticketId", superOpsTicketId)));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            JsonNode data = root.path("data").path("getTicket");
            if (data.isMissingNode() || data.isNull())
                return Optional.empty();

            return Optional.of(objectMapper.treeToValue(data, SuperOpsTicket.class));

        } catch (Throwable e) {
            log.error("[SuperOps] getTicket failed for {}: {}", superOpsTicketId, e.getMessage());
            return Optional.empty();
        }
    }

    // ─── GET TICKET CONVERSATIONS ────────────────────────────────────────────
    // Docs query: getTicketConversationList(input: TicketIdentifierInput!) : [TicketConversation]
    // Returns all conversation entries for a ticket — filter by type on the caller side:
    //   DESCRIPTION      → initial ticket content
    //   REQ_REPLY        → requester replies
    //   TECH_REPLY       → technician replies
    //   REQ_NOTIFICATION → automated notifications to requester
    //   TECH_NOTIFICATION→ automated notifications to technician

    public List<SuperOpsConversation> getTicketConversations(String superOpsTicketId) {
        if (!isEnabled() || superOpsTicketId == null)
            return List.of();

        String query = """
                query getTicketConversationList($input: TicketIdentifierInput!) {
                    getTicketConversationList(input: $input) {
                        conversationId
                        content
                        time
                        user
                        type
                    }
                }
                """;

        try {
            String body = postGraphQL(query, Map.of("input", Map.of("ticketId", superOpsTicketId)));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            JsonNode listNode = root.path("data").path("getTicketConversationList");
            if (!listNode.isArray()) {
                log.warn("[SuperOps] getTicketConversationList returned no array for ticket {}. Body: {}",
                        superOpsTicketId, body);
                return List.of();
            }

            List<SuperOpsConversation> conversations = new ArrayList<>();
            for (JsonNode node : listNode) {
                conversations.add(objectMapper.treeToValue(node, SuperOpsConversation.class));
            }

            log.info("[SuperOps] Fetched {} conversations for ticket {}", conversations.size(), superOpsTicketId);
            return conversations;

        } catch (Throwable e) {
            log.error("[SuperOps] getTicketConversationList failed for {}: {}", superOpsTicketId, e.getMessage());
            return List.of();
        }
    }

    // ─── GET TICKET NOTES ────────────────────────────────────────────────────
    // Docs query: getTicketNoteList(input: TicketIdentifierInput!) : [Note]
    // Returns notes with privacyType: PUBLIC or PRIVATE

    public List<SuperOpsNote> getTicketNotes(String superOpsTicketId) {
        if (!isEnabled() || superOpsTicketId == null)
            return List.of();

        String query = """
                query getTicketNoteList($input: TicketIdentifierInput!) {
                    getTicketNoteList(input: $input) {
                        noteId
                        content
                        privacyType
                        time
                        user
                    }
                }
                """;

        try {
            String body = postGraphQL(query, Map.of("input", Map.of("ticketId", superOpsTicketId)));
            JsonNode root = objectMapper.readTree(body);
            checkForErrors(root, body);

            JsonNode listNode = root.path("data").path("getTicketNoteList");
            if (!listNode.isArray()) {
                log.warn("[SuperOps] getTicketNoteList returned no array for ticket {}. Body: {}",
                        superOpsTicketId, body);
                return List.of();
            }

            List<SuperOpsNote> notes = new ArrayList<>();
            for (JsonNode node : listNode) {
                notes.add(objectMapper.treeToValue(node, SuperOpsNote.class));
            }

            log.info("[SuperOps] Fetched {} notes for ticket {}", notes.size(), superOpsTicketId);
            return notes;

        } catch (Throwable e) {
            log.error("[SuperOps] getTicketNoteList failed for {}: {}", superOpsTicketId, e.getMessage());
            return List.of();
        }
    }

    // ─── DELETE TICKET ────────────────────────────────────────────────────────

    /**
     * Hard-deletes a ticket in SuperOps.
     * Falls back to closing if the delete mutation is not available on the plan.
     */
    public boolean deleteTicket(String superOpsTicketId) {
        if (!isEnabled() || superOpsTicketId == null)
            return false;

        String mutation = """
                mutation deleteTicket($input: TicketIdentifierInput!) {
                    deleteTicket(input: $input) {
                        ticketId
                        displayId
                    }
                }
                """;

        try {
            String body = postGraphQL(mutation, Map.of("input", Map.of("ticketId", superOpsTicketId)));
            JsonNode root = objectMapper.readTree(body);
            log.info("[SuperOps] deleteTicket response: {}", body);
            checkForErrors(root, body);

            log.info("[SuperOps] Ticket {} deleted from SuperOps", superOpsTicketId);
            return true;

        } catch (Throwable e) {
            // If the plan doesn't support deleteTicket, fall back to closing it
            log.warn("[SuperOps] deleteTicket failed for {} ({}), falling back to close", superOpsTicketId,
                    e.getMessage());
            return updateTicketStatus(superOpsTicketId, "CLOSED", "Deleted from VegaOps");
        }
    }

    // ─── CREATE CLIENT USER (requester) ──────────────────────────────────────

    /**
     * Creates a new requester (end-user) under a SuperOps client company.
     * Returns the new userId, or empty on failure / if user already exists.
     *
     * Required fields: clientAccountId, firstName, lastName, email
     */
    public Optional<String> createClientUser(String clientAccountId, String firstName, String lastName, String email) {
        if (!isEnabled() || clientAccountId == null || email == null)
            return Optional.empty();

        String mutation = """
                mutation createClientUser($input: CreateClientUserInput!) {
                    createClientUser(input: $input) {
                        userId
                        email
                        firstName
                        lastName
                    }
                }
                """;

        Map<String, Object> inputMap = new java.util.HashMap<>();
        inputMap.put("accountId", clientAccountId);
        inputMap.put("email", email);
        inputMap.put("firstName", firstName != null ? firstName : "");
        inputMap.put("lastName", lastName != null ? lastName : "");

        try {
            String body = postGraphQL(mutation, Map.of("input", inputMap));
            JsonNode root = objectMapper.readTree(body);
            log.info("[SuperOps] createClientUser raw response: {}", body);
            checkForErrors(root, body);

            JsonNode data = root.path("data").path("createClientUser");
            if (data.isMissingNode() || data.isNull()) {
                log.warn("[SuperOps] createClientUser returned no data for email={}", email);
                return Optional.empty();
            }

            String userId = data.path("userId").asText(null);
            log.info("[SuperOps] Created client user '{}' under client {} → userId={}", email, clientAccountId, userId);
            return Optional.ofNullable(userId);

        } catch (Throwable e) {
            // Duplicate email throws a GraphQL error — log and skip
            log.warn("[SuperOps] createClientUser failed for '{}' (client {}): {}", email, clientAccountId,
                    e.getMessage());
            return Optional.empty();
        }
    }

    // ─── CREATE CLIENT ────────────────────────────────────────────────────────

    /**
     * Creates a new client (company) in SuperOps.
     * Returns the new accountId, or empty on failure.
     */
    public Optional<String> createClient(String name) {
        if (!isEnabled())
            return Optional.empty();

        String mutation = """
                mutation createClient($input: CreateClientInput!) {
                    createClient(input: $input) {
                        accountId
                        name
                        status
                    }
                }
                """;

        Map<String, Object> inputMap = new java.util.HashMap<>();
        inputMap.put("name", name);

        try {
            String body = postGraphQL(mutation, Map.of("input", inputMap));
            JsonNode root = objectMapper.readTree(body);
            log.info("[SuperOps] createClient raw response: {}", body);
            checkForErrors(root, body);

            JsonNode data = root.path("data").path("createClient");
            if (data.isMissingNode() || data.isNull()) {
                log.warn("[SuperOps] createClient returned no data for: {}", name);
                return Optional.empty();
            }

            String accountId = data.path("accountId").asText(null);
            log.info("[SuperOps] Created client '{}' → accountId={}", name, accountId);
            return Optional.ofNullable(accountId);

        } catch (Throwable e) {
            log.error("[SuperOps] createClient failed for '{}': {}", name, e.getMessage());
            return Optional.empty();
        }
    }

    // ─── INTERNAL HELPERS ─────────────────────────────────────────────────────

    private String postGraphQL(String query, Map<String, Object> variables) {
        if (isCircuitOpen()) {
            throw new RuntimeException("[SuperOps] Circuit is OPEN — request blocked");
        }

        Map<String, Object> body = Map.of(
                "query", query,
                "variables", variables);

        try {
            String response = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .onStatus(status -> status.is4xxClientError() || status.is5xxServerError(),
                            resp -> resp.bodyToMono(String.class)
                                    .defaultIfEmpty("<empty body>")
                                    .flatMap(errBody -> {
                                        log.error("[SuperOps] HTTP {} error body: {}", resp.statusCode(), errBody);
                                        return reactor.core.publisher.Mono.error(
                                                new RuntimeException(
                                                        "SuperOps HTTP " + resp.statusCode() + ": " + errBody));
                                    }))
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();
            recordSuccess();
            return response;
        } catch (Throwable e) {
            recordFailure();
            throw new RuntimeException("[SuperOps] API call failed: " + e.getMessage(), e);
        }
    }

    private void checkForErrors(JsonNode root, String rawBody) {
        JsonNode errors = root.path("errors");
        if (errors.isArray() && !errors.isEmpty()) {
            String msg = errors.get(0).path("message").asText("Unknown GraphQL error");
            log.error("[SuperOps] GraphQL error: {} | Full body: {}", msg, rawBody);
            throw new RuntimeException("[SuperOps] GraphQL error: " + msg);
        }
    }

    /**
     * VegaOps TicketStatus → SuperOps status string.
     * Uses the exact status labels from the SuperOps portal.
     */
    private String mapStatusToSuperOps(String vegaOpsStatus) {
        if (vegaOpsStatus == null)
            return "New";
        return switch (vegaOpsStatus.toUpperCase()) {
            // Active
            case "NEW" -> "New";
            case "UNASSIGNED" -> "Unassigned";
            case "ASSIGNED" -> "Assigned";
            case "WORK_IN_PROGRESS" -> "Work In Progress";
            // Waiting / on hold
            case "ON_HOLD" -> "On Hold";
            case "CLIENT_UPDATED" -> "Client Updated";
            case "FOLLOW_UP" -> "Follow up";
            case "FOLLOW_UP_01" -> "Follow-up 01";
            case "FOLLOW_UP_02" -> "Follow-up 02";
            case "FOLLOW_UP_03" -> "Follow-up 03";
            case "WAITING_CLIENT_RESPONSE" -> "Waiting > Client Response";
            case "WAITING_CLIENT_APPROVAL" -> "Waiting > Client Approval";
            case "WAITING_CLIENT_VERIFICATION" -> "Waiting > Client Verification";
            case "WAITING_3RD_PARTY_VENDOR" -> "Waiting > 3rd Party Vendor";
            case "WAITING_PARTS_SPARES" -> "Waiting > Parts/Spares";
            case "WAITING_QUOTE_REQUEST_RMA" -> "Waiting > Quote Request/RMA";
            case "WAITING_TECH_NEXT_ACTION" -> "Waiting > Tech Next Action";
            // Scheduled
            case "SCHEDULED_MAINTENANCE" -> "Scheduled > Maintenance";
            case "SCHEDULED_ON_SITE" -> "Scheduled > On Site";
            case "SCHEDULED_ONBOARDING" -> "Scheduled > On/Off-boarding";
            case "SCHEDULED_WITH_CLIENT" -> "Scheduled > With Client";
            case "SCHEDULED_WITH_VENDOR" -> "Scheduled > With Vendor";
            // Escalation
            case "ESCALATE_MANAGER_REVIEW" -> "Escalate > Manager Review";
            // Terminal
            case "RESOLVED" -> "Resolved";
            case "RESOLVED_NO_USER_RESPONSE" -> "Resolved > No User Response";
            case "CLOSED" -> "Closed";
            case "CANCELLED" -> "Cancelled";
            // Legacy fallbacks
            case "OPEN", "IN_PROGRESS" -> "Work In Progress";
            case "PENDING_USER" -> "Waiting > Client Response";
            case "PENDING_VENDOR" -> "Waiting > 3rd Party Vendor";
            default -> "Unassigned";
        };
    }

    /**
     * VegaOps TicketPriority → SuperOps priority string
     */
    private String mapPriorityToSuperOps(String vegaOpsPriority) {
        if (vegaOpsPriority == null)
            return "medium";
        return switch (vegaOpsPriority.toUpperCase()) {
            case "LOW" -> "low";
            case "MEDIUM" -> "medium";
            case "HIGH" -> "high";
            case "CRITICAL" -> "urgent";
            default -> "medium";
        };
    }
}
