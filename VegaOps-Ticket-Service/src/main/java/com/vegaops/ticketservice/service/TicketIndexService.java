package com.vegaops.ticketservice.service;

import com.vegaops.ticketservice.elasticsearch.TicketDocument;
import com.vegaops.ticketservice.elasticsearch.TicketSearchRepository;
import com.vegaops.ticketservice.entity.Ticket;
import com.vegaops.ticketservice.repository.TicketRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class TicketIndexService {

    private static final int REINDEX_BATCH_SIZE = 500;

    private final TicketSearchRepository searchRepository;
    private final TicketRepository ticketRepository;

    public void index(Ticket ticket) {
        try {
            searchRepository.save(TicketDocument.from(ticket));
            log.debug("[ES] Indexed ticket {}", ticket.getTicketNumber());
        } catch (Exception e) {
            log.warn("[ES] Failed to index ticket {}: {}", ticket.getTicketNumber(), e.getMessage());
        }
    }

    public void delete(String ticketId) {
        try {
            searchRepository.deleteById(ticketId);
            log.debug("[ES] Deleted ticket {}", ticketId);
        } catch (Exception e) {
            log.warn("[ES] Failed to delete ticket {}: {}", ticketId, e.getMessage());
        }
    }

    @EventListener(ApplicationReadyEvent.class)
    @Async
    public void reindexOnStartup() {
        try {
            long dbCount = ticketRepository.count();
            long esCount = searchRepository.count();

            if (esCount >= dbCount && dbCount > 0) {
                log.info("[ES] Ticket index up-to-date ({} docs), skipping re-index", esCount);
                return;
            }

            log.info("[ES] Re-indexing {} tickets from DB (ES has {} docs)...", dbCount, esCount);
            int page = 0;
            long totalIndexed = 0;
            Page<Ticket> batch;
            do {
                batch = ticketRepository.findAll(PageRequest.of(page, REINDEX_BATCH_SIZE));
                List<TicketDocument> docs = batch.getContent().stream()
                        .map(TicketDocument::from)
                        .toList();
                searchRepository.saveAll(docs);
                totalIndexed += docs.size();
                page++;
            } while (batch.hasNext());

            log.info("[ES] Re-index complete — {} tickets indexed", totalIndexed);
        } catch (Exception e) {
            log.warn("[ES] Startup re-index failed (ES may not be ready): {}", e.getMessage());
        }
    }
}
