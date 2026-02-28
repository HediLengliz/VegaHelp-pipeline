package com.vegaops.asset.service;

import com.vegaops.asset.entity.enums.AssetStatus;
import com.vegaops.asset.repository.AssetRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AssetStatsService {

    private final AssetRepository assetRepository;

    public Long getTotalAssetsCount() {
        return assetRepository.count();
    }

    public Map<String, Long> getAssetsByPlatform() {
        return assetRepository.countByOsNameGrouped().stream()
                .collect(Collectors.toMap(
                        row -> (String) row[0],
                        row -> (Long) row[1]));
    }

    public Map<String, Long> getAssetsByStatus() {
        return assetRepository.countByStatusGrouped().stream()
                .collect(Collectors.toMap(
                        row -> ((AssetStatus) row[0]).name(),
                        row -> (Long) row[1]));
    }

    public Map<String, Long> getAssetsByClient() {
        return assetRepository.countByDepartmentGrouped().stream()
                .collect(Collectors.toMap(
                        row -> (String) row[0],
                        row -> (Long) row[1]));
    }

    public Long getAssetsAddedThisMonth() {
        LocalDateTime startOfMonth = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        return assetRepository.countCreatedAfter(startOfMonth);
    }
}
