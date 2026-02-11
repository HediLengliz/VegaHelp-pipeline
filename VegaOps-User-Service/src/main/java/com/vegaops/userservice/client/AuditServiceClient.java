package com.vegaops.userservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.Map;

@FeignClient(name = "VegaOps-Audit-Service", url = "${services.audit.url:http://localhost:8083}")
public interface AuditServiceClient {

    @GetMapping("/audit/stats/count")
    Long getTotalAuditLogsCount();

    @GetMapping("/audit/stats/by-action")
    Map<String, Long> getAuditLogsByAction(@RequestParam int days);

    @GetMapping("/audit/stats/by-user")
    Map<String, Long> getAuditLogsByUser(@RequestParam int days);

    @GetMapping("/audit/stats/today")
    Long getAuditLogsToday();

    @GetMapping("/audit/stats/this-week")
    Long getAuditLogsThisWeek();

    @GetMapping("/audit/stats/high-risk-this-month")
    Long getHighRiskActionsThisMonth();
}
