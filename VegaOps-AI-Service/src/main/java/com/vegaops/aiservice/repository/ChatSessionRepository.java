package com.vegaops.aiservice.repository;

import com.vegaops.aiservice.entity.ChatSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ChatSessionRepository extends JpaRepository<ChatSession, Long> {
    
    List<ChatSession> findByUserIdOrderByUpdatedAtDesc(String userId);
    
    Optional<ChatSession> findBySessionId(String sessionId);
    
    Optional<ChatSession> findBySessionIdAndUserId(String sessionId, String userId);
    
    boolean existsBySessionIdAndUserId(String sessionId, String userId);
    
    @Modifying
    @Query("UPDATE ChatSession cs SET cs.isActive = false WHERE cs.userId = :userId AND cs.sessionId = :sessionId")
    void deactivateSession(@Param("userId") String userId, @Param("sessionId") String sessionId);
    
    @Modifying
    @Query("UPDATE ChatSession cs SET cs.isActive = false WHERE cs.userId = :userId")
    void deactivateAllSessions(@Param("userId") String userId);
    
    @Query("SELECT cs FROM ChatSession cs LEFT JOIN FETCH cs.messages WHERE cs.userId = :userId AND cs.isActive = true ORDER BY cs.updatedAt DESC")
    List<ChatSession> findActiveSessionsWithMessages(@Param("userId") String userId);
    
    @Query("SELECT cs FROM ChatSession cs LEFT JOIN FETCH cs.messages WHERE cs.sessionId = :sessionId AND cs.userId = :userId")
    Optional<ChatSession> findBySessionIdAndUserIdWithMessages(@Param("sessionId") String sessionId, @Param("userId") String userId);
    
    @Modifying
    @Query("DELETE FROM ChatSession cs WHERE cs.updatedAt < :date AND cs.isActive = false")
    int deleteOldInactiveSessions(@Param("date") LocalDateTime date);
}
