package com.vegaops.ticketservice.repository;

import com.vegaops.ticketservice.entity.SuperOpsSyncOutbox;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface SuperOpsSyncOutboxRepository extends JpaRepository<SuperOpsSyncOutbox, UUID> {

    /** Fetch up to N entries that are ready to be processed. */
    @Query("""
        SELECT o FROM SuperOpsSyncOutbox o
        WHERE o.status = 'PENDING'
          AND o.nextRetryAt <= :now
        ORDER BY o.createdAt ASC
        LIMIT :limit
        """)
    List<SuperOpsSyncOutbox> findPendingEntries(@Param("now") LocalDateTime now,
                                                @Param("limit") int limit);

    /** How many entries are still pending or failed (for the health endpoint). */
    long countByStatus(SuperOpsSyncOutbox.Status status);

    @Modifying
    @Query("UPDATE SuperOpsSyncOutbox o SET o.status = 'PENDING' WHERE o.ticketId = :ticketId AND o.status = 'FAILED'")
    void requeueFailedForTicket(@Param("ticketId") UUID ticketId);
}
