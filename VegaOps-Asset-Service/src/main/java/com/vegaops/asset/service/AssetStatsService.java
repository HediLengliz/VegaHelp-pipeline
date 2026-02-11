package com.vegaops.asset.service;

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
        // Use osName as platform (e.g., "Windows 11", "macOS", "Ubuntu")
        return assetRepository.findAll()
                .stream()
                .filter(asset -> asset.getOsName() != null)
                .collect(Collectors.groupingBy(
                        asset -> asset.getOsName(),
                        Collectors.counting()));
    }

    public Map<String, Long> getAssetsByStatus() {
        return assetRepository.findAll()
                .stream()
                .filter(asset -> asset.getStatus() != null)
                .collect(Collectors.groupingBy(
                        asset -> asset.getStatus().name(),
                        Collectors.counting()));
    }

    public Map<String, Long> getAssetsByClient() {
        // Use department as a proxy for "client" grouping
        return assetRepository.findAll()
                .stream()
                .filter(asset -> asset.getDepartment() != null)
                .collect(Collectors.groupingBy(
                        asset -> asset.getDepartment(),
                        Collectors.counting()));
    }

    public Long getAssetsAddedThisMonth() {
        LocalDateTime startOfMonth = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        return assetRepository.findAll()
                .stream()
                .filter(asset -> asset.getCreatedAt() != null && asset.getCreatedAt().isAfter(startOfMonth))
                .count();
    }
}
