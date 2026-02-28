package com.vegaops.ticketservice.controller;

import com.vegaops.ticketservice.dto.request.AddCommentRequest;
import com.vegaops.ticketservice.dto.response.CommentResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import com.vegaops.ticketservice.service.CommentService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/tickets/comments")
@RequiredArgsConstructor
@Tag(name = "Comment Service", description = "Ticket Comments API")
public class CommentController {
    private final CommentService commentService;

    @PostMapping("/addcomment/{ticketId}")
    @Operation(summary = "Add comment to ticket")
    public ResponseEntity<CommentResponse> addComment(
            @PathVariable UUID ticketId,
            @Valid @RequestBody AddCommentRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt.getSubject();
        String userName = jwt.getClaimAsString("name");
        String userEmail = jwt.getClaimAsString("email");
        String userRole = extractRole(jwt);

        CommentResponse response = commentService.addComment(
                ticketId, request, userId, userName, userEmail, userRole);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/addcommentbynumber/{ticketNumber}")
    @Operation(summary = "Add comment by ticket number")
    public ResponseEntity<CommentResponse> addCommentByNumber(
            @PathVariable String ticketNumber,
            @Valid @RequestBody AddCommentRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt.getSubject();
        String userName = jwt.getClaimAsString("name");
        String userEmail = jwt.getClaimAsString("email");
        String userRole = extractRole(jwt);

        CommentResponse response = commentService.addCommentByTicketNumber(
                ticketNumber, request, userId, userName, userEmail, userRole);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/getcomments/{ticketId}")
    @Operation(summary = "Get comments for a ticket (filtered by user role)")
    public ResponseEntity<List<CommentResponse>> getComments(
            @PathVariable UUID ticketId,
            @AuthenticationPrincipal Jwt jwt) {

        if (jwt == null) {
            // Unauthenticated - return public only
            return ResponseEntity.ok(commentService.getPublicComments(ticketId));
        }

        String userId = jwt.getSubject();
        String userRole = extractRole(jwt);

        return ResponseEntity.ok(commentService.getCommentsForUser(ticketId, userId, userRole));
    }

    @GetMapping("/getpubliccomments/{ticketId}")
    @Operation(summary = "Get public comments only")
    public ResponseEntity<List<CommentResponse>> getPublicComments(@PathVariable UUID ticketId) {
        return ResponseEntity.ok(commentService.getPublicComments(ticketId));
    }

    @GetMapping("/getcomment/{commentId}")
    @Operation(summary = "Get comment by ID")
    public ResponseEntity<CommentResponse> getComment(@PathVariable UUID commentId) {
        return ResponseEntity.ok(commentService.getComment(commentId));
    }

    @PutMapping("/updatecomment/{commentId}")
    @Operation(summary = "Update comment")
    public ResponseEntity<CommentResponse> updateComment(
            @PathVariable UUID commentId,
            @RequestParam String content,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt.getSubject();
        String userName = jwt.getClaimAsString("name");

        return ResponseEntity.ok(commentService.updateComment(commentId, content, userId, userName));
    }

    @DeleteMapping("/deletecomment/{commentId}")
    @Operation(summary = "Delete comment")
    public ResponseEntity<Void> deleteComment(
            @PathVariable UUID commentId,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = jwt.getSubject();
        commentService.deleteComment(commentId, userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/addreaction/{commentId}")
    @Operation(summary = "Add emoji reaction to comment")
    public ResponseEntity<CommentResponse> addReaction(
            @PathVariable UUID commentId,
            @RequestParam String emoji) {
        return ResponseEntity.ok(commentService.addReaction(commentId, emoji));
    }

    private String extractRole(Jwt jwt) {
        // Extract role from JWT claims
        try {
            var realmAccess = jwt.getClaimAsMap("realm_access");
            if (realmAccess != null) {
                @SuppressWarnings("unchecked")
                var roles = (List<String>) realmAccess.get("roles");
                if (roles != null && !roles.isEmpty()) {
                    return roles.stream()
                            .filter(r -> r.startsWith("HELPDESK") || r.startsWith("IT_") || r.startsWith("SUPER_"))
                            .findFirst()
                            .orElse("USER");
                }
            }
        } catch (Exception e) {
            // ignore
        }
        return "USER";
    }
}
