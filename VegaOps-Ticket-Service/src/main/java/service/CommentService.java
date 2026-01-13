package service;
import dto.request.AddCommentRequest;
import dto.response.CommentResponse;
import entity.*;
import event.TicketEventPublisher;
import exception.TicketNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import repository.*;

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
    private final NotificationService notificationService;

    /**
     * Add comment to ticket
     */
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

        // Send notification if public comment
        if (request.isPublic() && request.isNotifyRequester() && !userId.equals(ticket.getRequesterId())) {
            notificationService.notifyRequesterOfComment(ticket, comment);
        }

        return mapToResponse(comment);
    }

    //Add comment by ticket number
    public CommentResponse addCommentByTicketNumber(String ticketNumber, AddCommentRequest request,
                                                    String userId, String userName, String userEmail, String userRole) {
        Ticket ticket = ticketRepository.findByTicketNumber(ticketNumber)
                .orElseThrow(() -> new TicketNotFoundException("Ticket not found: " + ticketNumber));
        return addComment(ticket.getId(), request, userId, userName, userEmail, userRole);
    }

    //Get all comments for a ticket
    @Transactional(readOnly = true)
    public List<CommentResponse> getComments(UUID ticketId) {
        return commentRepository.findByTicketIdOrderByCreatedAtAsc(ticketId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    //Get public comments only (for requester view)
    @Transactional(readOnly = true)
    public List<CommentResponse> getPublicComments(UUID ticketId) {
        return commentRepository.findByTicketIdAndIsPublicTrueOrderByCreatedAtAsc(ticketId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    //Get comment by ID
    @Transactional(readOnly = true)
    public CommentResponse getComment(UUID commentId) {
        TicketComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found: " + commentId));
        return mapToResponse(comment);
    }

    //Update comment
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

    //Delete comment
    public void deleteComment(UUID commentId, String userId) {
        TicketComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found: " + commentId));

        // Only author or admin can delete
        if (!comment.getAuthorId().equals(userId)) {
            throw new RuntimeException("Only the author can delete this comment");
        }

        commentRepository.delete(comment);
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
                .build();
    }
}
