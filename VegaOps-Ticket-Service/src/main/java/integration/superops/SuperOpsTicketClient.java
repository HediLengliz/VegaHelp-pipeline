package integration.superops;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import dto.SuperOpsTicket;
import dto.SuperOpsTicketListResponse;
import jakarta.annotation.PostConstruct;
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

@Component
@Slf4j
public class SuperOpsTicketClient {

    @Value("${integration.superops.enabled:false}")
    private boolean enabled;

    @Value("${integration.superops.api-url:https://api.superops.ai/msp}")
    private String apiUrl;

    @Value("${integration.superops.api-key:}")
    private String apiKey;

    @Value("${integration.superops.subdomain:vegaops}")
    private String subdomain;

    @Value("${integration.superops.timeout:60}")
    private int timeoutSeconds;

    private WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @PostConstruct
    public void init() {
        if (enabled && apiKey != null && !apiKey.isEmpty()) {
            this.webClient = WebClient.builder()
                    .baseUrl(apiUrl)
                    .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .defaultHeader("Authorization", "Bearer " + apiKey)
                    .defaultHeader("CustomerSubDomain", subdomain)
                    .build();
            log.info("SuperOps Ticket client initialized - Subdomain: {}", subdomain);
        } else {
            log.warn("SuperOps Ticket client is disabled or not configured");
        }
    }

    // Fetch ticket list from SuperOps
    public SuperOpsTicketListResponse getTicketList(int page, int pageSize) {
        if (!isEnabled()) {
            return SuperOpsTicketListResponse.builder()
                    .tickets(new ArrayList<>())
                    .totalCount(0)
                    .build();
        }

        try {
            String query = """
                        query getTicketList($input: ListInfoInput!) {
                            getTicketList(input: $input) {
                                tickets {
                                    ticketId
                                    ticketNumber
                                    subject
                                    description
                                    status { name }
                                    priority { name }
                                    category { name }
                                    requester { userId name email }
                                    assignee { userId name }
                                    createdAt
                                    updatedAt
                                }
                                listInfo {
                                    hasMorePages
                                    totalCount
                                    currentPage
                                }
                            }
                        }
                    """;

            Map<String, Object> variables = Map.of(
                    "input", Map.of(
                            "page", page,
                            "pageSize", pageSize));

            Map<String, Object> body = Map.of(
                    "query", query,
                    "variables", variables);

            String responseBody = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            return parseTicketListResponse(responseBody);

        } catch (Exception e) {
            log.error("Failed to fetch ticket list from SuperOps: {}", e.getMessage(), e);
            return SuperOpsTicketListResponse.builder()
                    .tickets(new ArrayList<>())
                    .totalCount(0)
                    .error(e.getMessage())
                    .build();
        }
    }

    private SuperOpsTicketListResponse parseTicketListResponse(String response) {
        try {
            JsonNode root = objectMapper.readTree(response);

            JsonNode errors = root.path("errors");
            if (errors.isArray() && errors.size() > 0) {
                return SuperOpsTicketListResponse.builder()
                        .tickets(new ArrayList<>())
                        .totalCount(0)
                        .error(errors.get(0).path("message").asText())
                        .build();
            }

            JsonNode data = root.path("data").path("getTicketList");
            JsonNode ticketsNode = data.path("tickets");
            JsonNode listInfo = data.path("listInfo");

            List<SuperOpsTicket> tickets = new ArrayList<>();
            if (ticketsNode.isArray()) {
                for (JsonNode ticketNode : ticketsNode) {
                    tickets.add(parseTicket(ticketNode));
                }
            }

            return SuperOpsTicketListResponse.builder()
                    .tickets(tickets)
                    .totalCount(listInfo.path("totalCount").asInt(0))
                    .hasMorePages(listInfo.path("hasMorePages").asBoolean(false))
                    .currentPage(listInfo.path("currentPage").asInt(1))
                    .build();

        } catch (Exception e) {
            log.error("Failed to parse ticket list response: {}", e.getMessage(), e);
            return SuperOpsTicketListResponse.builder()
                    .tickets(new ArrayList<>())
                    .totalCount(0)
                    .error(e.getMessage())
                    .build();
        }
    }

    private SuperOpsTicket parseTicket(JsonNode node) {
        return SuperOpsTicket.builder()
                .ticketId(node.path("ticketId").asText())
                .ticketNumber(node.path("ticketNumber").asText())
                .subject(node.path("subject").asText())
                .description(node.path("description").asText())
                .status(node.path("status").path("name").asText())
                .priority(node.path("priority").path("name").asText())
                .category(node.path("category").path("name").asText())
                .requesterId(node.path("requester").path("userId").asText())
                .requesterName(node.path("requester").path("name").asText())
                .requesterEmail(node.path("requester").path("email").asText())
                .assigneeId(node.path("assignee").path("userId").asText())
                .assigneeName(node.path("assignee").path("name").asText())
                .createdAt(node.path("createdAt").asText())
                .updatedAt(node.path("updatedAt").asText())
                .build();
    }

    // Update ticket status in SuperOps
    public boolean updateTicketStatus(String superOpsTicketId, String statusName) {
        if (!isEnabled()) {
            return false;
        }

        try {
            String query = """
                        mutation updateTicket($input: UpdateTicketInput!) {
                            updateTicket(input: $input) {
                                ticket {
                                    ticketId
                                    status {
                                        name
                                    }
                                }
                            }
                        }
                    """;

            Map<String, Object> variables = Map.of(
                    "input", Map.of(
                            "ticketId", superOpsTicketId,
                            "status", Map.of("name", statusName)));

            Map<String, Object> body = Map.of(
                    "query", query,
                    "variables", variables);

            String response = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            log.info("Successfully updated SuperOps ticket {} status to {}", superOpsTicketId, statusName);
            return true;

        } catch (Exception e) {
            log.error("Failed to update ticket status in SuperOps: {}", e.getMessage());
            return false;
        }
    }

    public boolean isEnabled() {
        return enabled && webClient != null;
    }
}
