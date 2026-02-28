package com.vegaops.ticketservice.service;

import com.vegaops.ticketservice.dto.request.AddCommentRequest;
import com.vegaops.ticketservice.dto.response.CommentResponse;
import com.vegaops.ticketservice.entity.*;
import com.vegaops.ticketservice.event.TicketEventPublisher;
import com.vegaops.ticketservice.event.NotificationEventPublisher;
import com.vegaops.ticketservice.exception.TicketNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.vegaops.ticketservice.repository.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class CommentService {
    private final TicketRepository ticketRepository;
    private final TicketCommentRepository commentRepository;
    private final TicketHistoryRepository historyRepository;
    private final TicketEventPublisher eventPublisher;
    private final NotificationEventPublisher notificationEventPublisher;
    private final SuperOpsSyncService superOpsSyncService;

    // Add comment to ticket
    public CommentResponse addComment(UUID ticketId, AddCommentRequest request,
            String userId, String userName, String userEmail, String userRole) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new TicketNotFoundException("Ticket not found: " + ticketId));

        log.info("Adding comment to ticket: {} by user: {}", ticket.getTicketNumber(), userName);

        TicketComment comment = TicketComment.builder()
                .ticket(ticket)
                .content(request.getContent())
                .authorId(userId)
                .authorName(userName)
                .authorEmail(userEmail)
                .authorRole(userRole)
                .isPublic(request.isPublic())
                .emailMessageId(request.getEmailMessageId())
                .inReplyTo(request.getInReplyTo())
                .parentId(request.getParentId())
                .build();

        comment = commentRepository.save(comment);

        // Record first response time if this is the first agent response
        if (ticket.getFirstResponseAt() == null && !userId.equals(ticket.getRequesterId())) {
            ticket.setFirstResponseAt(LocalDateTime.now());
            ticketRepository.save(ticket);
        }

        // Record history
        recordHistory(ticket, request.isPublic() ? "COMMENT_ADDED" : "INTERNAL_NOTE_ADDED",
                "comment", null, request.isPublic() ? "Public comment" : "Internal note",
                userId, userName);

        // Publish event
        eventPublisher.publishCommentAdded(ticket, comment);

        // Send notifications via Kafka (bidirectional)
        if (request.isPublic()) {
            notificationEventPublisher.notifyCommentAdded(ticket, comment);
        }

        // Sync comment to SuperOps asynchronously
        superOpsSyncService.pushComment(ticket, request.getContent(), request.isPublic());

        return mapToResponse(comment);
    }

    // Add comment by ticket number
    public CommentResponse addCommentByTicketNumber(String ticketNumber, AddCommentRequest request,
            String userId, String userName, String userEmail, String userRole) {
        Ticket ticket = ticketRepository.findByTicketNumber(ticketNumber)
                .orElseThrow(() -> new TicketNotFoundException("Ticket not found: " + ticketNumber));
        return addComment(ticket.getId(), request, userId, userName, userEmail, userRole);
    }

    // Get all comments for a ticket
    @Transactional(readOnly = true)
    public List<CommentResponse> getComments(UUID ticketId) {
        return commentRepository.findByTicketIdOrderByCreatedAtAsc(ticketId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Get comments filtered by user role and ticket participation
    @Transactional(readOnly = true)
    public List<CommentResponse> getCommentsForUser(UUID ticketId, String userId, String userRole) {
        // Admins, IT support, helpdesk agents see all comments (public + internal)
        if (isPrivilegedRole(userRole)) {
            return getComments(ticketId);
        }

        // Check if user is the ticket assignee - they also see all comments
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new TicketNotFoundException("Ticket not found: " + ticketId));

        if (userId.equals(ticket.getAssigneeId())) {
            return getComments(ticketId);
        }

        // Regular users (requesters, etc.) only see public comments
        return getPublicComments(ticketId);
    }

    private boolean isPrivilegedRole(String role) {
        if (role == null) return false;
        return role.startsWith("HELPDESK") || role.startsWith("IT_") ||
               role.startsWith("SUPER_") || role.equals("ADMIN") || role.equals("AGENT");
    }

    // Get public comments only (for requester view)
    @Transactional(readOnly = true)
    public List<CommentResponse> getPublicComments(UUID ticketId) {
        return commentRepository.findByTicketIdAndIsPublicTrueOrderByCreatedAtAsc(ticketId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Get comment by ID
    @Transactional(readOnly = true)
    public CommentResponse getComment(UUID commentId) {
        TicketComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found: " + commentId));
        return mapToResponse(comment);
    }

    // Update comment
    public CommentResponse updateComment(UUID commentId, String newContent, String userId, String userName) {
        TicketComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found: " + commentId));

        // Only author can edit their comment
        if (!comment.getAuthorId().equals(userId)) {
            throw new RuntimeException("Only the author can edit this comment");
        }

        comment.setContent(newContent);
        comment.setEditedAt(LocalDateTime.now());
        comment = commentRepository.save(comment);

        return mapToResponse(comment);
    }

    // Delete comment
    public void deleteComment(UUID commentId, String userId) {
        TicketComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found: " + commentId));

        // Only author or admin can delete
        if (!comment.getAuthorId().equals(userId)) {
            throw new RuntimeException("Only the author can delete this comment");
        }

        commentRepository.delete(comment);
    }

    // Add emoji reaction to comment
    public CommentResponse addReaction(UUID commentId, String emoji) {
        TicketComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found: " + commentId));

        java.util.Map<String, Integer> reactions = comment.getReactions();
        reactions.put(emoji, reactions.getOrDefault(emoji, 0) + 1);

        comment = commentRepository.save(comment);
        return mapToResponse(comment);
    }

    // HELPER METHODS
    // Record ticket history
    private void recordHistory(Ticket ticket, String action, String field, String oldValue, String newValue,
            String userId, String userName) {
        TicketHistory history = TicketHistory.builder()
                .ticketId(ticket.getId())
                .ticketNumber(ticket.getTicketNumber())
                .action(action)
                .field(field)
                .oldValue(oldValue)
                .newValue(newValue)
                .performedById(userId)
                .performedByName(userName)
                .build();

        historyRepository.save(history);
    }

    // Map TicketComment entity to CommentResponse DTO
    private CommentResponse mapToResponse(TicketComment comment) {
        return CommentResponse.builder()
                .id(comment.getId())
                .content(comment.getContent())
                .authorId(comment.getAuthorId())
                .authorName(comment.getAuthorName())
                .authorEmail(comment.getAuthorEmail())
                .authorRole(comment.getAuthorRole())
                .isPublic(comment.isPublic())
                .createdAt(comment.getCreatedAt())
                .editedAt(comment.getEditedAt())
                .parentId(comment.getParentId())
                .reactions(comment.getReactions())
                .build();
    }
}
