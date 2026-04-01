package com.vegaops.asset.service;

import com.vegaops.asset.elasticsearch.AssetDocument;
import com.vegaops.asset.elasticsearch.AssetSearchRepository;
import com.vegaops.asset.entity.Asset;
import com.vegaops.asset.repository.AssetRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

import java.util.List;

/**
 * Keeps Elasticsearch in sync with PostgreSQL assets.
 * Called on create/update/delete from AssetService.
 * On startup, performs a full re-index if the ES index is empty.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AssetIndexService {

    private static final int REINDEX_BATCH_SIZE = 500;

    private final AssetSearchRepository searchRepository;
    private final AssetRepository assetRepository;

    public void index(Asset asset) {
        try {
            searchRepository.save(AssetDocument.from(asset));
            log.debug("[ES] Indexed asset {}", asset.getAssetTag());
        } catch (Exception e) {
            log.warn("[ES] Failed to index asset {}: {}", asset.getAssetTag(), e.getMessage());
        }
    }

    public void delete(String assetId) {
        try {
            searchRepository.deleteById(assetId);
            log.debug("[ES] Deleted asset {}", assetId);
        } catch (Exception e) {
            log.warn("[ES] Failed to delete asset {}: {}", assetId, e.getMessage());
        }
    }

    /**
     * Full re-index from PostgreSQL to Elasticsearch.
     * Runs async on startup if the ES index has fewer docs than the DB.
     * Uses pagination to avoid loading all assets into memory at once.
     */
    @EventListener(ApplicationReadyEvent.class)
    @Async
    public void reindexOnStartup() {
        try {
            long dbCount = assetRepository.count();
            long esCount = searchRepository.count();

            if (esCount >= dbCount && dbCount > 0) {
                log.info("[ES] Index up-to-date ({} docs), skipping re-index", esCount);
                return;
            }

            log.info("[ES] Re-indexing {} assets from DB (ES has {} docs)...", dbCount, esCount);
            int page = 0;
            long totalIndexed = 0;
            Page<Asset> batch;
            do {
                batch = assetRepository.findAll(PageRequest.of(page, REINDEX_BATCH_SIZE));
                List<AssetDocument> docs = batch.getContent().stream()
                        .map(AssetDocument::from)
                        .toList();
                searchRepository.saveAll(docs);
                totalIndexed += docs.size();
                page++;
            } while (batch.hasNext());

            log.info("[ES] Re-index complete — {} assets indexed", totalIndexed);
        } catch (Exception e) {
            log.warn("[ES] Startup re-index failed (ES may not be ready): {}", e.getMessage());
        }
    }
}
