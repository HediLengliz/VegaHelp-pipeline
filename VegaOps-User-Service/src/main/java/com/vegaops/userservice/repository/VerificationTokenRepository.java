package com.vegaops.userservice.repository;

import com.vegaops.userservice.domain.VerificationToken;
import com.vegaops.userservice.domain.enums.TokenType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VerificationTokenRepository extends JpaRepository<VerificationToken, UUID> {

    Optional<VerificationToken> findByTokenAndTokenType(String token, TokenType tokenType);

    @Modifying
    @Query("DELETE FROM VerificationToken v WHERE v.userId = :userId AND v.tokenType = :tokenType")
    void deleteByUserIdAndTokenType(@Param("userId") UUID userId, @Param("tokenType") TokenType tokenType);

    @Modifying
    @Query("DELETE FROM VerificationToken v WHERE v.expiresAt < :now")
    void deleteExpiredTokens(@Param("now") LocalDateTime now);
}
