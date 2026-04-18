package com.vegaops.aiservice;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class AiServiceApplicationTests {

    @Test
    void applicationClassExists() {
        assertDoesNotThrow(() -> Class.forName("com.vegaops.aiservice.AiServiceApplication"));
    }

    @Test
    void mainMethodExists() throws Exception {
        var method = AiServiceApplication.class.getDeclaredMethod("main", String[].class);
        assertNotNull(method);
    }
}
