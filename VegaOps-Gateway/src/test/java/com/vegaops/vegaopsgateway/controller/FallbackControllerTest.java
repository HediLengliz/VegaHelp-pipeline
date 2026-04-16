package com.vegaops.vegaopsgateway.controller;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FallbackControllerTest {

    private final FallbackController controller = new FallbackController();

    @Test
    void identityFallbackReturnsServiceUnavailablePayload() {
        assertFallbackResponse(controller.identityFallback(), "Identity Service");
    }

    @Test
    void assetFallbackReturnsServiceUnavailablePayload() {
        assertFallbackResponse(controller.assetFallback(), "Asset Service");
    }

    @Test
    void bitlockerFallbackReturnsServiceUnavailablePayload() {
        assertFallbackResponse(controller.bitlockerFallback(), "Bitlocker Service");
    }

    @Test
    void ticketFallbackReturnsServiceUnavailablePayload() {
        assertFallbackResponse(controller.ticketFallback(), "Ticket Service");
    }

    @Test
    void auditFallbackReturnsServiceUnavailablePayload() {
        assertFallbackResponse(controller.auditFallback(), "Audit Service");
    }

    @Test
    void userFallbackReturnsServiceUnavailablePayload() {
        assertFallbackResponse(controller.userFallback(), "User Service");
    }

    private void assertFallbackResponse(ResponseEntity<Map<String, Object>> response, String serviceName) {
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, response.getStatusCode());
        Map<String, Object> body = response.getBody();
        assertNotNull(body);
        assertEquals(503, body.get("status"));
        assertEquals("Service Unavailable", body.get("error"));
        assertEquals(serviceName + " is currently unavailable. Please try again later.", body.get("message"));
        assertTrue(String.valueOf(body.get("timestamp")).contains("T"));
    }
}
