package com.vegaops.userservice.repository;

import com.vegaops.userservice.domain.OtpVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OtpVerificationRepository extends JpaRepository<OtpVerification, UUID> {

    @Query("SELECT o FROM OtpVerification o WHERE o.userId = :userId AND o.expiresAt > :now AND o.verifiedAt IS NULL ORDER BY o.createdAt DESC LIMIT 1")
    Optional<OtpVerification> findLatestValidOtp(@Param("userId") UUID userId, @Param("now") LocalDateTime now);

    @Modifying
    @Query("DELETE FROM OtpVerification o WHERE o.userId = :userId AND o.verifiedAt IS NULL")
    void deleteUnverifiedByUserId(@Param("userId") UUID userId);

    @Modifying
    @Query("DELETE FROM OtpVerification o WHERE o.expiresAt < :now")
    void deleteExpiredOtps(@Param("now") LocalDateTime now);
}
