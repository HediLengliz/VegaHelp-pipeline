package com.vegaops.vegaopsgateway.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/fallback")
public class FallbackController {

    @RequestMapping("/identity")
    public ResponseEntity<Map<String, Object>> identityFallback() {
        return buildFallbackResponse("Identity Service");
    }

    @RequestMapping("/asset")
    public ResponseEntity<Map<String, Object>> assetFallback() {
        return buildFallbackResponse("Asset Service");
    }

    @RequestMapping("/bitlocker")
    public ResponseEntity<Map<String, Object>> bitlockerFallback() {
        return buildFallbackResponse("Bitlocker Service");
    }

    @RequestMapping("/ticket")
    public ResponseEntity<Map<String, Object>> ticketFallback() {
        return buildFallbackResponse("Ticket Service");
    }

    @RequestMapping("/audit")
    public ResponseEntity<Map<String, Object>> auditFallback() {
        return buildFallbackResponse("Audit Service");
    }

    @RequestMapping("/user")
    public ResponseEntity<Map<String, Object>> userFallback() {
        return buildFallbackResponse("User Service");
    }

    private ResponseEntity<Map<String, Object>> buildFallbackResponse(String serviceName) {
        Map<String, Object> response = new HashMap<>();
        response.put("timestamp", LocalDateTime.now().toString());
        response.put("status", HttpStatus.SERVICE_UNAVAILABLE.value());
        response.put("error", "Service Unavailable");
        response.put("message", serviceName + " is currently unavailable. Please try again later.");

        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(response);
    }
}
