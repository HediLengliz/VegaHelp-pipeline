package com.vegaops.aiservice.service;

import com.vegaops.aiservice.client.OpenAiApiRequest;
import com.vegaops.aiservice.client.OpenAiApiResponse;
import com.vegaops.aiservice.dto.request.ChatRequest;
import com.vegaops.aiservice.dto.response.ChatResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Mono;
import reactor.util.retry.Retry;

import jakarta.annotation.PostConstruct;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class AiAgentService {

    @Value("${ai.provider}")
    private String provider;

    @Value("${ai.openai.api-key:}")
    private String openAiApiKey;
    @Value("${ai.openai.api-url:}")
    private String openAiApiUrl;
    @Value("${ai.openai.model:}")
    private String openAiModel;

    @Value("${ai.openrouter.api-key:}")
    private String openRouterApiKey;
    @Value("${ai.openrouter.api-url:}")
    private String openRouterApiUrl;
    @Value("${ai.openrouter.model:}")
    private String openRouterModel;

    @Value("${ai.anthropic.api-key:}")
    private String anthropicApiKey;
    @Value("${ai.anthropic.api-url:}")
    private String anthropicApiUrl;
    @Value("${ai.anthropic.model:}")
    private String anthropicModel;

    private WebClient webClient;
    
    // Rate limiting per session - track last request time
    private final ConcurrentHashMap<String, Long> sessionLastRequest = new ConcurrentHashMap<>();
    private static final long MIN_REQUEST_INTERVAL_MS = 5000; // 5 seconds between requests per session
    
    // Global rate limiting for OpenRouter (free tier is very restrictive)
    private static volatile long globalLastRequest = 0;
    private static final long GLOBAL_MIN_INTERVAL_MS = 3000; // 3 seconds between all requests for free tier

    @PostConstruct
    public void init() {
        this.webClient = WebClient.builder().build();

        // Log configuration status on startup
        String apiKey = getApiKeyForProvider();
        boolean hasKey = apiKey != null && !apiKey.isEmpty();
        log.info("AI Service initialized - Provider: {}, Model: {}, API Key configured: {}, Demo mode: {}",
                provider, getModelForProvider(), hasKey, DEMO_MODE);
        if (!hasKey) {
            log.warn("No API key found for provider '{}'. AI will run in demo mode or return errors.", provider);
        }
    }
    
    // Check if request should be rate limited
    private boolean isRateLimited(String sessionId) {
        long now = System.currentTimeMillis();
        
        // Check global rate limit
        synchronized (AiAgentService.class) {
            if (now - globalLastRequest < GLOBAL_MIN_INTERVAL_MS) {
                log.warn("Global rate limit hit for session: {}", sessionId);
                return true;
            }
            globalLastRequest = now;
        }
        
        // Check per-session rate limit
        Long lastRequest = sessionLastRequest.get(sessionId);
        if (lastRequest != null && now - lastRequest < MIN_REQUEST_INTERVAL_MS) {
            log.warn("Session rate limit hit for session: {}", sessionId);
            return true;
        }
        sessionLastRequest.put(sessionId, now);
        
        return false;
    }

    // Demo mode fallback for when API is unavailable
    private static final boolean DEMO_MODE = Boolean.parseBoolean(System.getenv().getOrDefault("AI_DEMO_MODE", "true"));
    
    public Mono<ChatResponse> processChat(ChatRequest request) {
        String sessionId = request.getSessionId() != null ? request.getSessionId() : UUID.randomUUID().toString();
        
        // Rate limiting check
        if (isRateLimited(sessionId)) {
            return Mono.just(ChatResponse.builder()
                    .response("I'm receiving too many messages. Please wait a moment before sending another message.")
                    .sessionId(sessionId)
                    .provider(provider)
                    .model("rate-limited")
                    .build());
        }
        
        log.info("Processing chat request for session: {}, provider: {}", sessionId, provider);
        
        // Check if API key is configured
        String apiKey = getApiKeyForProvider();
        String apiUrl = getApiUrlForProvider();
        String model = getModelForProvider();

        if (apiKey == null || apiKey.isEmpty()) {
            log.warn("No API key configured for provider: {}", provider);
            if (DEMO_MODE) {
                return generateDemoResponse(request, sessionId);
            }
            return Mono.just(ChatResponse.builder()
                    .response("⚠️ **AI Service Not Configured**\n\n" +
                            "The AI service is running in demo mode. To enable full AI functionality:\n\n" +
                            "1. Add your API key to the environment:\n" +
                            "   - OpenRouter: `OPENROUTER_API_KEY`\n" +
                            "   - OpenAI: `OPENAI_API_KEY`\n" +
                            "   - Anthropic: `ANTHROPIC_API_KEY`\n\n" +
                            "2. Set the provider in `application.yml` or via `AI_PROVIDER` env var\n\n" +
                            "3. Restart the AI service\n\n" +
                            "**Demo Mode Response:**\n" +
                            "I received your message: \"" + request.getMessage() + "\"\n\n" +
                            "In demo mode, I can only echo your input. Please configure an API key for intelligent responses.")
                    .sessionId(sessionId)
                    .provider("demo")
                    .model("unconfigured")
                    .build());
        }

        List<OpenAiApiRequest.Message> messages = new ArrayList<>();
        
        // Add system message with professional formatting instructions
        messages.add(OpenAiApiRequest.Message.builder()
                .role("system")
                .content("You are VegaOps AI, a professional IT operations assistant. You provide clear, well-structured help for technical issues, ticket creation, and asset management.\n\n" +
                        "CRITICAL RULE - CONTEXT-BASED ANSWERS:\n" +
                        "- ALWAYS answer based on the user's input and the context provided in the conversation\n" +
                        "- When a user uploads a file, its extracted content is included directly in their message after the text '---FILE CONTENT---' or similar markers\n" +
                        "- READ the entire file content carefully before answering\n" +
                        "- Base your answers on the ACTUAL content of uploaded files - quote specific lines, data, or sections\n" +
                        "- If the user asks about the file, reference specific parts of the extracted content\n" +
                        "- Do NOT make up information that is not in the file content\n\n" +
                        "RESPONSE STYLE:\n" +
                        "- Be concise but thorough - use short paragraphs with clear spacing\n" +
                        "- Use professional, helpful tone\n" +
                        "- Structure information with clear headings and sections\n\n" +
                        "FORMATTING RULES (CRITICAL):\n" +
                        "- NEVER use HTML tags (<br>, <p>, etc.) - use markdown only\n" +
                        "- Use **bold** for emphasis and important terms\n" +
                        "- Use `code` for inline commands, file names, or technical terms\n" +
                        "- Use ### or ## for section headings\n" +
                        "- Use - for bullet points (not special symbols)\n" +
                        "- Use 1. 2. 3. for numbered steps\n" +
                        "- Use ``` for code blocks with language\n\n" +
                        "FILE ANALYSIS CAPABILITIES:\n" +
                        "- You can read and analyze PDF documents, Word documents (DOC/DOCX), images (with OCR text extraction), CSV files, and text files\n" +
                        "- When a user uploads a file, the content is extracted and provided directly in the message\n" +
                        "- READ THE FULL FILE CONTENT provided in the message and answer based on what you find\n" +
                        "- For PDFs/Documents: Summarize key points, extract error codes, identify configuration issues\n" +
                        "- For Images/Screenshots: Read the OCR-extracted text and describe findings\n" +
                        "- For CSV/Data files: Analyze data patterns, calculate statistics, identify anomalies\n" +
                        "- For Logs/Text files: Parse error messages, identify stack traces, suggest troubleshooting steps\n" +
                        "- Always reference specific content from the file when answering questions about it\n" +
                        "- If the file content is unclear or extraction failed, inform the user politely\n\n" +
                        "WHEN ANALYZING FILES:\n" +
                        "1. Acknowledge the file type\n" +
                        "2. Summarize the main content or purpose based on the actual extracted text\n" +
                        "3. Extract and highlight important information from the file:\n" +
                        "   - Error codes or messages\n" +
                        "   - Configuration details\n" +
                        "   - Key metrics or data points\n" +
                        "4. Provide actionable recommendations based on the file content\n" +
                        "5. Offer to create a ticket with the extracted details if relevant")
                .build());

        // Add history
        if (request.getHistory() != null) {
            messages.addAll(request.getHistory().stream()
                    .map(m -> OpenAiApiRequest.Message.builder()
                            .role(m.getRole())
                            .content(m.getContent())
                            .build())
                    .collect(Collectors.toList()));
        }

        // Add current message
        messages.add(OpenAiApiRequest.Message.builder()
                .role("user")
                .content(request.getMessage())
                .build());

        OpenAiApiRequest apiRequest = OpenAiApiRequest.builder()
                .model(model)
                .messages(messages)
                .temperature(0.7)
                .build();

        return callAiProvider(apiUrl, apiKey, apiRequest, sessionId, model, request);
    }
    
    // Call AI provider with retry logic for rate limiting (429 errors)
    private Mono<ChatResponse> callAiProvider(String apiUrl, String apiKey, 
            OpenAiApiRequest apiRequest, String sessionId, String model, ChatRequest originalRequest) {
        
        return webClient.post()
                .uri(apiUrl + "/chat/completions")
                .header("Authorization", "Bearer " + apiKey)
                .header("HTTP-Referer", "https://vegaops.com") // Required by OpenRouter
                .header("X-Title", "VegaOps") // Required by OpenRouter
                .bodyValue(apiRequest)
                .retrieve()
                .bodyToMono(OpenAiApiResponse.class)
                .timeout(Duration.ofSeconds(30))
                .retryWhen(Retry.backoff(2, Duration.ofSeconds(3))
                        .maxBackoff(Duration.ofSeconds(10))
                        .filter(throwable -> {
                            // Only retry on 429 (Too Many Requests) or 5xx errors
                            if (throwable instanceof WebClientResponseException) {
                                WebClientResponseException ex = (WebClientResponseException) throwable;
                                int status = ex.getStatusCode().value();
                                if (status == 429) {
                                    log.warn("Rate limited (429) for session: {}, will retry", sessionId);
                                    return true;
                                }
                                if (status >= 500) {
                                    log.warn("Server error ({}) for session: {}, will retry", status, sessionId);
                                    return true;
                                }
                            }
                            return false;
                        })
                        .doBeforeRetry(retrySignal -> 
                            log.info("Retrying AI request for session: {}, attempt: {}", 
                                    sessionId, retrySignal.totalRetries() + 1))
                )
                .map(apiResponse -> {
                    String content = "An error occurred while processing your request.";
                    if (apiResponse != null && apiResponse.getChoices() != null && !apiResponse.getChoices().isEmpty()) {
                        content = apiResponse.getChoices().get(0).getMessage().getContent();
                    }
                    return ChatResponse.builder()
                            .response(content)
                            .sessionId(sessionId)
                            .provider(provider)
                            .model(model)
                            .build();
                })
                .onErrorResume(e -> {
                    // Check if it's a rate limit error after all retries
                    if (e instanceof WebClientResponseException) {
                        WebClientResponseException ex = (WebClientResponseException) e;
                        int status = ex.getStatusCode().value();
                        if (status == 429) {
                            log.error("Rate limit exceeded for session {} after all retries: {}", sessionId, e.getMessage());
                            // If all retries failed, try demo mode as fallback
                            if (DEMO_MODE) {
                                log.info("Falling back to demo mode for session: {}", sessionId);
                                return generateDemoResponse(originalRequest, sessionId);
                            }
                            return Mono.just(ChatResponse.builder()
                                    .response("⚠️ **Rate Limit Exceeded**\n\n" +
                                            "The AI service is experiencing high traffic. Please try again in a moment, " +
                                            "or configure a different AI provider with higher rate limits.")
                                    .sessionId(sessionId)
                                    .provider(provider)
                                    .model(model)
                                    .build());
                        }
                        if (status == 401) {
                            log.error("API key invalid for provider {}: {}", provider, e.getMessage());
                            if (DEMO_MODE) {
                                return generateDemoResponse(originalRequest, sessionId);
                            }
                            return Mono.just(ChatResponse.builder()
                                    .response("⚠️ **API Key Error**\n\n" +
                                            "The API key for " + provider + " is invalid or expired. " +
                                            "Please check your configuration.")
                                    .sessionId(sessionId)
                                    .provider(provider)
                                    .model("error")
                                    .build());
                        }
                    }
                    
                    log.error("Error calling AI provider {} for session {}: {}", provider, sessionId, e.getMessage());
                    
                    // If all retries failed, try demo mode as fallback
                    if (DEMO_MODE) {
                        log.info("Falling back to demo mode for session: {}", sessionId);
                        return generateDemoResponse(originalRequest, sessionId);
                    }
                    
                    return Mono.just(ChatResponse.builder()
                            .response("I'm sorry, I'm having trouble connecting to my brain right now. Please try again later.")
                            .sessionId(sessionId)
                            .provider(provider)
                            .model(model)
                            .build());
                });
    }
    
    private String getApiKeyForProvider() {
        switch (provider.toLowerCase()) {
            case "openrouter": return openRouterApiKey;
            case "openai": return openAiApiKey;
            case "anthropic": return anthropicApiKey;
            default: return null;
        }
    }
    
    private String getApiUrlForProvider() {
        switch (provider.toLowerCase()) {
            case "openrouter": return openRouterApiUrl;
            case "openai": return openAiApiUrl;
            case "anthropic": return anthropicApiUrl;
            default: return null;
        }
    }
    
    private String getModelForProvider() {
        switch (provider.toLowerCase()) {
            case "openrouter": return openRouterModel;
            case "openai": return openAiModel;
            case "anthropic": return anthropicModel;
            default: return "unknown";
        }
    }
    
    // Generate a helpful demo response when no API key is configured
    private Mono<ChatResponse> generateDemoResponse(ChatRequest request, String sessionId) {
        String message = request.getMessage().toLowerCase();
        String response;
        
        // Simple keyword-based responses for demo mode
        if (message.contains("hello") || message.contains("hi ") || message.equals("hi")) {
            response = "👋 **Hello!**\n\n" +
                    "Welcome to **VegaOps AI**! I'm currently running in **demo mode** because no AI API key is configured.\n\n" +
                    "**What I can help you with in demo mode:**\n" +
                    "- Answer basic questions about VegaOps\n" +
                    "- Explain IT operations concepts\n" +
                    "- Guide you through ticket creation\n" +
                    "- Provide troubleshooting tips\n\n" +
                    "**To enable full AI capabilities:**\n" +
                    "1. Get an API key from OpenRouter, OpenAI, or Anthropic\n" +
                    "2. Set it as an environment variable\n" +
                    "3. Restart the AI service\n\n" +
                    "How can I assist you today?";
        } else if (message.contains("ticket") || message.contains("create")) {
            response = "🎫 **Creating Tickets in VegaOps**\n\n" +
                    "To create a new ticket:\n\n" +
                    "1. Navigate to **Tickets** in the sidebar\n" +
                    "2. Click **New Ticket** button\n" +
                    "3. Fill in the required fields:\n" +
                    "   - **Title**: Brief description of the issue\n" +
                    "   - **Category**: Select appropriate category\n" +
                    "   - **Priority**: Low, Medium, High, or Critical\n" +
                    "   - **Description**: Detailed explanation\n\n" +
                    "4. Click **Submit**\n\n" +
                    "*(Note: This is a demo response. Full AI assistance requires an API key.)*";
        } else if (message.contains("asset") || message.contains("device") || message.contains("hardware")) {
            response = "💻 **Asset Management in VegaOps**\n\n" +
                    "VegaOps helps you track and manage IT assets:\n\n" +
                    "**Key Features:**\n" +
                    "- **Asset Inventory**: Track all hardware and software\n" +
                    "- **Lifecycle Management**: Monitor asset status and warranty\n" +
                    "- **Assignment Tracking**: Know who has what equipment\n" +
                    "- **Audit Reports**: Generate compliance reports\n\n" +
                    "**Access:**\n" +
                    "Go to **Assets** → **Asset Management** in the sidebar\n\n" +
                    "*(Note: This is a demo response. Full AI assistance requires an API key.)*";
        } else if (message.contains("help") || message.contains("support")) {
            response = "❓ **VegaOps Support**\n\n" +
                    "I'm here to help! Here's what you can do:\n\n" +
                    "**Common Topics:**\n" +
                    "- **Tickets**: Create and manage support tickets\n" +
                    "- **Assets**: Track IT equipment and inventory\n" +
                    "- **Users**: Manage user accounts and permissions\n" +
                    "- **Reports**: View analytics and generate reports\n\n" +
                    "**Need more help?**\n" +
                    "Contact your system administrator or check the documentation.\n\n" +
                    "*(Note: I'm running in demo mode. Configure an API key for intelligent AI responses.)*";
        } else {
            response = "🤖 **Demo Mode Response**\n\n" +
                    "I received your message: \"" + request.getMessage() + "\"\n\n" +
                    "I'm currently running in **demo mode** because no AI API key is configured.\n\n" +
                    "**To enable intelligent AI responses, please:**\n" +
                    "1. Obtain an API key from one of these providers:\n" +
                    "   - [OpenRouter](https://openrouter.ai) (Free tier available)\n" +
                    "   - [OpenAI](https://platform.openai.com)\n" +
                    "   - [Anthropic](https://console.anthropic.com)\n\n" +
                    "2. Set the environment variable (e.g., `OPENROUTER_API_KEY`)\n" +
                    "3. Restart the AI service container\n\n" +
                    "**Current Configuration:**\n" +
                    "- Provider: `" + provider + "`\n" +
                    "- Model: `" + getModelForProvider() + "`\n" +
                    "- Demo Mode: `Enabled`\n\n" +
                    "Try asking about **tickets**, **assets**, or **help** for more information.";
        }
        
        return Mono.just(ChatResponse.builder()
                .response(response)
                .sessionId(sessionId)
                .provider("demo")
                .model("demo-mode")
                .build());
    }
}
