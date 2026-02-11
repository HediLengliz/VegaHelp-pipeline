package com.vegaops.aiservice.repository;

import com.vegaops.aiservice.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    
    List<ChatMessage> findBySession_SessionIdOrderByTimestampAsc(String sessionId);
    
    @Modifying
    @Query("DELETE FROM ChatMessage cm WHERE cm.session.sessionId = :sessionId")
    void deleteBySessionId(@Param("sessionId") String sessionId);
    
    @Query("SELECT COUNT(cm) FROM ChatMessage cm WHERE cm.session.sessionId = :sessionId")
    long countBySessionId(@Param("sessionId") String sessionId);
}
