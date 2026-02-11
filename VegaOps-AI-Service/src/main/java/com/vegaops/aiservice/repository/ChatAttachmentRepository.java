package com.vegaops.aiservice.repository;

import com.vegaops.aiservice.entity.ChatAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatAttachmentRepository extends JpaRepository<ChatAttachment, Long> {
    
    List<ChatAttachment> findBySessionId(String sessionId);
    
    List<ChatAttachment> findBySessionIdAndExtractionStatus(String sessionId, String extractionStatus);
    
    List<ChatAttachment> findByMessageId(Long messageId);
}
