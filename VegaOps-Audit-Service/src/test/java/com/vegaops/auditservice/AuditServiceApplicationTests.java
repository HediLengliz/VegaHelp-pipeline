package com.vegaops.auditservice;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class AuditServiceApplicationTests {

    @Test
    void applicationClassExists() {
        assertDoesNotThrow(() -> Class.forName("com.vegaops.auditservice.AuditServiceApplication"));
    }

    @Test
    void mainMethodExists() throws Exception {
        var method = AuditServiceApplication.class.getDeclaredMethod("main", String[].class);
        assertNotNull(method);
    }
}
