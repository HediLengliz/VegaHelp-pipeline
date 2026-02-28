package com.vegaops.ticketservice.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "ticket_comments", indexes = {
        @Index(name = "idx_comment_ticket", columnList = "ticket_id"),
        @Index(name = "idx_comment_author", columnList = "authorId"),
        @Index(name = "idx_comment_created", columnList = "createdAt")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketComment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ticket_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Ticket ticket;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @Column(nullable = false, length = 100)
    private String authorId;

    @Column(nullable = false, length = 255)
    private String authorName;

    @Column(length = 255)
    private String authorEmail;

    @Column(length = 50)
    private String authorRole;

    // true = visible to requester, false = internal note for agents only
    @Column(nullable = false)
    @Builder.Default
    private boolean isPublic = true;

    // For email threading
    @Column(length = 255)
    private String emailMessageId;

    // For reply tracking
    @Column(length = 255)
    private String inReplyTo;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    // Optional: edited timestamp
    private LocalDateTime editedAt;

    // For threaded comments
    @Column(name = "parent_id")
    private UUID parentId;

    // For emoji reactions (emoji -> count)
    @ElementCollection
    @CollectionTable(name = "ticket_comment_reactions", joinColumns = @JoinColumn(name = "comment_id"))
    @MapKeyColumn(name = "emoji")
    @Column(name = "count")
    @Builder.Default
    private java.util.Map<String, Integer> reactions = new java.util.HashMap<>();
}
