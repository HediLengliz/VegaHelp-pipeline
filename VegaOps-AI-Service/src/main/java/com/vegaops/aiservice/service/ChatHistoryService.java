package com.vegaops.aiservice.service;

import com.vegaops.aiservice.dto.request.ChatRequest;
import com.vegaops.aiservice.entity.ChatMessage;
import com.vegaops.aiservice.entity.ChatSession;
import com.vegaops.aiservice.repository.ChatMessageRepository;
import com.vegaops.aiservice.repository.ChatSessionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class ChatHistoryService {

    private final ChatSessionRepository sessionRepository;
    private final ChatMessageRepository messageRepository;

    @Transactional(readOnly = true)
    public List<ChatSession> getUserChatHistory(String userId) {
        return sessionRepository.findByUserIdOrderByUpdatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public Optional<ChatSession> getSessionWithMessages(String sessionId, String userId) {
        return sessionRepository.findBySessionIdAndUserIdWithMessages(sessionId, userId);
    }

    @Transactional
    public ChatSession createOrUpdateSession(String userId, String sessionId, String title) {
        Optional<ChatSession> existing = sessionRepository.findBySessionIdAndUserId(sessionId, userId);
        
        if (existing.isPresent()) {
            ChatSession session = existing.get();
            if (title != null && !title.isBlank()) {
                session.setTitle(title);
            }
            return sessionRepository.save(session);
        }
        
        ChatSession newSession = ChatSession.builder()
                .userId(userId)
                .sessionId(sessionId)
                .title(title != null ? title : "New Chat")
                .isActive(true)
                .build();
        
        return sessionRepository.save(newSession);
    }

    @Transactional
    public void saveMessage(String userId, String sessionId, String role, String content, 
                           boolean hasAttachments, String attachmentNames) {
        ChatSession session = sessionRepository.findBySessionIdAndUserId(sessionId, userId)
                .orElseGet(() -> createOrUpdateSession(userId, sessionId, 
                        role.equals("user") ? truncateTitle(content) : "New Chat"));
        
        ChatMessage message = ChatMessage.builder()
                .session(session)
                .role(role)
                .content(content)
                .hasAttachments(hasAttachments)
                .attachmentNames(attachmentNames)
                .build();
        
        messageRepository.save(message);
        
        // Update session title if this is the first user message
        if (role.equals("user") && session.getMessages().isEmpty() && session.getTitle().equals("New Chat")) {
            session.setTitle(truncateTitle(content));
            sessionRepository.save(session);
        }
    }

    @Transactional
    public void deleteSession(String userId, String sessionId) {
        sessionRepository.deactivateSession(userId, sessionId);
        log.info("Deactivated chat session {} for user {}", sessionId, userId);
    }

    @Transactional
    public void clearAllSessions(String userId) {
        sessionRepository.deactivateAllSessions(userId);
        log.info("Deactivated all chat sessions for user {}", userId);
    }

    @Transactional
    public void permanentlyDeleteSession(String userId, String sessionId) {
        Optional<ChatSession> session = sessionRepository.findBySessionIdAndUserId(sessionId, userId);
        session.ifPresent(s -> {
            messageRepository.deleteBySessionId(sessionId);
            sessionRepository.delete(s);
            log.info("Permanently deleted chat session {} for user {}", sessionId, userId);
        });
    }

    public boolean sessionExists(String sessionId, String userId) {
        return sessionRepository.existsBySessionIdAndUserId(sessionId, userId);
    }

    public List<ChatRequest.ChatMessage> getSessionMessages(String sessionId, String userId) {
        return getSessionWithMessages(sessionId, userId)
                .map(session -> session.getMessages().stream()
                        .map(msg -> new ChatRequest.ChatMessage(msg.getRole(), msg.getContent()))
                        .collect(Collectors.toList()))
                .orElse(List.of());
    }

    private String truncateTitle(String content) {
        if (content == null || content.isBlank()) {
            return "New Chat";
        }
        // Remove newlines and truncate
        String clean = content.replaceAll("\\s+", " ").trim();
        if (clean.length() > 40) {
            return clean.substring(0, 37) + "...";
        }
        return clean;
    }
}
