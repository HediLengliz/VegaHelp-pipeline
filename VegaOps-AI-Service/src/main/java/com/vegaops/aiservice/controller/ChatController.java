package com.vegaops.aiservice.controller;

import com.vegaops.aiservice.dto.request.ChatRequest;
import com.vegaops.aiservice.dto.response.ChatResponse;
import com.vegaops.aiservice.entity.ChatAttachment;
import com.vegaops.aiservice.entity.ChatSession;
import com.vegaops.aiservice.service.AiAgentService;
import com.vegaops.aiservice.service.ChatHistoryService;
import com.vegaops.aiservice.service.ExportService;
import com.vegaops.aiservice.service.FileProcessingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "AI Chat", description = "Endpoints for interacting with the AI Agent and managing chat history")
@SecurityRequirement(name = "bearerAuth")
public class ChatController {

    private final AiAgentService aiAgentService;
    private final ChatHistoryService chatHistoryService;
    private final FileProcessingService fileProcessingService;
    private final ExportService exportService;

    // Extract user ID from JWT token
    private String getUserIdFromJwt(Jwt jwt) {
        if (jwt == null) {
            return null;
        }
        // Try preferred_username first (Keycloak standard), then sub, then email
        String username = jwt.getClaimAsString("preferred_username");
        if (username == null || username.isEmpty()) {
            username = jwt.getClaimAsString("sub");
        }
        if (username == null || username.isEmpty()) {
            username = jwt.getClaimAsString("email");
        }
        return username;
    }

    @PostMapping("/chat")
    @Operation(summary = "Send a message to the AI Assistant")
    public Mono<ResponseEntity<ChatResponse>> chat(
            @RequestBody ChatRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        
        // Save user message to history
        if (userId != null && request.getMessage() != null) {
            chatHistoryService.saveMessage(userId, request.getSessionId(), 
                    "user", request.getMessage(), false, null);
        }
        
        return aiAgentService.processChat(request)
                .map(response -> {
                    // Save AI response to history
                    if (userId != null && response.getResponse() != null) {
                        chatHistoryService.saveMessage(userId, response.getSessionId(),
                                "assistant", response.getResponse(), false, null);
                    }
                    return ResponseEntity.ok(response);
                });
    }

    @PostMapping(value = "/chat/with-attachment", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Send a message to the AI Assistant with file attachment")
    public Mono<ResponseEntity<ChatResponse>> chatWithAttachment(
            @RequestParam("message") String message,
            @RequestParam("sessionId") String sessionId,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        log.info("Processing chat with attachment for session: {} from user: {}", sessionId, userId);
        
        try {
            // Validate file
            if (file == null || file.isEmpty()) {
                return Mono.just(ResponseEntity.badRequest()
                        .body(ChatResponse.builder()
                                .response("No file was uploaded. Please select a file to attach.")
                                .sessionId(sessionId)
                                .build()));
            }
            
            // Process the file and extract content
            ChatAttachment attachment;
            try {
                attachment = fileProcessingService.processFile(file, sessionId, null);
            } catch (Exception e) {
                log.error("Failed to process file: {}", e.getMessage(), e);
                return Mono.just(ResponseEntity.ok()
                        .body(ChatResponse.builder()
                                .response("I received your message but couldn't process the attached file (" + file.getOriginalFilename() + "). " +
                                        "The file might be corrupted or in an unsupported format. Error: " + e.getMessage())
                                .sessionId(sessionId)
                                .build()));
            }
            
            // Get the extracted content
            String fileContent;
            try {
                fileContent = fileProcessingService.getAttachmentContentForAI(attachment.getId());
            } catch (Exception e) {
                log.error("Failed to get attachment content: {}", e.getMessage());
                fileContent = "[Error reading file content]";
            }
            
            // Combine message with file content using clear markers for AI
            String combinedMessage = message + "\n\n---FILE CONTENT---\n" + fileContent + "\n---END FILE CONTENT---";
            
            // Save user message to history with attachment reference
            if (userId != null) {
                try {
                    chatHistoryService.saveMessage(userId, sessionId, 
                            "user", message, true, file.getOriginalFilename());
                } catch (Exception e) {
                    log.warn("Failed to save message history: {}", e.getMessage());
                }
            }
            
            // Create chat request with combined content
            ChatRequest request = ChatRequest.builder()
                    .message(combinedMessage)
                    .sessionId(sessionId)
                    .build();
            
            return aiAgentService.processChat(request)
                    .map(response -> {
                        // Save AI response to history
                        if (userId != null && response.getResponse() != null) {
                            try {
                                chatHistoryService.saveMessage(userId, response.getSessionId(),
                                        "assistant", response.getResponse(), false, null);
                            } catch (Exception e) {
                                log.warn("Failed to save AI response history: {}", e.getMessage());
                            }
                        }
                        return ResponseEntity.ok(response);
                    });
        } catch (Exception e) {
            log.error("Unexpected error processing chat with attachment: {}", e.getMessage(), e);
            return Mono.just(ResponseEntity.status(500)
                    .body(ChatResponse.builder()
                            .response("Sorry, I encountered an error processing your file. Please try again with a different file or contact support if the issue persists.")
                            .sessionId(sessionId)
                            .build()));
        }
    }

    @PostMapping("/chat/upload")
    @Operation(summary = "Upload a file for AI processing")
    public ResponseEntity<ChatAttachment> uploadFile(
            @RequestParam("file") MultipartFile file,
            @RequestParam("sessionId") String sessionId,
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        log.info("Uploading file: {} for session: {}", file.getOriginalFilename(), sessionId);
        ChatAttachment attachment = fileProcessingService.processFile(file, sessionId, null);
        
        return ResponseEntity.ok(attachment);
    }

    @GetMapping("/chat/session/{sessionId}/attachments")
    @Operation(summary = "Get all attachments for a chat session")
    public ResponseEntity<List<ChatAttachment>> getSessionAttachments(
            @PathVariable String sessionId,
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        List<ChatAttachment> attachments = fileProcessingService.getSessionAttachments(sessionId);
        return ResponseEntity.ok(attachments);
    }

    @GetMapping("/chat/attachment/{attachmentId}/content")
    @Operation(summary = "Get attachment content for AI processing")
    public ResponseEntity<String> getAttachmentContent(
            @PathVariable Long attachmentId,
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        String content = fileProcessingService.getAttachmentContentForAI(attachmentId);
        return ResponseEntity.ok(content);
    }

    @DeleteMapping("/chat/attachment/{attachmentId}")
    @Operation(summary = "Delete an attachment")
    public ResponseEntity<Void> deleteAttachment(
            @PathVariable Long attachmentId,
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        fileProcessingService.deleteAttachment(attachmentId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/chat/history")
    @Operation(summary = "Get user's chat history")
    public ResponseEntity<List<ChatSession>> getChatHistory(
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        List<ChatSession> history = chatHistoryService.getUserChatHistory(userId);
        return ResponseEntity.ok(history);
    }

    @GetMapping("/chat/session/{sessionId}")
    @Operation(summary = "Get specific chat session with messages")
    public ResponseEntity<ChatSession> getSession(
            @PathVariable String sessionId,
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        return chatHistoryService.getSessionWithMessages(sessionId, userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/chat/session/{sessionId}")
    @Operation(summary = "Delete a chat session (soft delete)")
    public ResponseEntity<Void> deleteSession(
            @PathVariable String sessionId,
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        chatHistoryService.deleteSession(userId, sessionId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/chat/session/{sessionId}/permanent")
    @Operation(summary = "Permanently delete a chat session")
    public ResponseEntity<Void> permanentlyDeleteSession(
            @PathVariable String sessionId,
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        chatHistoryService.permanentlyDeleteSession(userId, sessionId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/chat/history")
    @Operation(summary = "Clear all chat history for user (soft delete)")
    public ResponseEntity<Void> clearAllHistory(
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        chatHistoryService.clearAllSessions(userId);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/chat/session/{sessionId}/title")
    @Operation(summary = "Update chat session title")
    public ResponseEntity<Void> updateSessionTitle(
            @PathVariable String sessionId,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        String title = body.get("title");
        if (title != null && !title.isBlank()) {
            chatHistoryService.createOrUpdateSession(userId, sessionId, title);
            return ResponseEntity.ok().build();
        }
        
        return ResponseEntity.badRequest().build();
    }

    // ==================== EXPORT ENDPOINTS ====================

    @GetMapping("/chat/session/{sessionId}/export/formats")
    @Operation(summary = "Get available export formats")
    public ResponseEntity<Map<String, String>> getExportFormats() {
        Map<String, String> formats = Map.of(
                "CSV", "Comma Separated Values - Good for data analysis",
                "DOC", "Microsoft Word Document - Formatted document",
                "PDF", "PDF Document - Professional formatted export",
                "TXT", "Plain Text - Simple text format"
        );
        return ResponseEntity.ok(formats);
    }

    @GetMapping("/chat/session/{sessionId}/export")
    @Operation(summary = "Export chat session to specified format")
    public ResponseEntity<ByteArrayResource> exportChat(
            @PathVariable String sessionId,
            @RequestParam("format") String format,
            @AuthenticationPrincipal Jwt jwt) {
        
        String userId = getUserIdFromJwt(jwt);
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }
        
        try {
            ExportService.ExportFormat exportFormat = ExportService.ExportFormat.valueOf(format.toUpperCase());
            byte[] data = exportService.exportChat(sessionId, userId, exportFormat);
            
            ByteArrayResource resource = new ByteArrayResource(data);
            
            String filename = "chat-export-" + sessionId + "." + exportService.getFileExtension(exportFormat);
            
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .contentType(MediaType.parseMediaType(exportService.getContentType(exportFormat)))
                    .contentLength(data.length)
                    .body(resource);
                    
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }
}
