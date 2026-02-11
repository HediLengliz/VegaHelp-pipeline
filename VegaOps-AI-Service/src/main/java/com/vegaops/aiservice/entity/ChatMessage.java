package com.vegaops.aiservice.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "chat_messages")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessage {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", referencedColumnName = "session_id")
    @JsonIgnore
    private ChatSession session;
    
    @Column(name = "role", nullable = false)
    private String role;
    
    @Column(name = "content", nullable = false, length = 10000)
    private String content;
    
    @CreationTimestamp
    @Column(name = "timestamp", updatable = false)
    private LocalDateTime timestamp;
    
    @Column(name = "has_attachments")
    @Builder.Default
    private Boolean hasAttachments = false;
    
    @Column(name = "attachment_names", length = 2000)
    private String attachmentNames;
}
