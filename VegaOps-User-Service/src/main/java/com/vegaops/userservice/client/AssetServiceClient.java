package com.vegaops.userservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

import java.util.Map;

@FeignClient(name = "VegaOps-Asset-Service", url = "${services.asset.url:http://localhost:8084}")
public interface AssetServiceClient {

    @GetMapping("/assets/stats/count")
    Long getTotalAssetsCount();

    @GetMapping("/assets/stats/by-platform")
    Map<String, Long> getAssetsByPlatform();

    @GetMapping("/assets/stats/by-status")
    Map<String, Long> getAssetsByStatus();

    @GetMapping("/assets/stats/by-client")
    Map<String, Long> getAssetsByClient();

    @GetMapping("/assets/stats/added-this-month")
    Long getAssetsAddedThisMonth();
}
