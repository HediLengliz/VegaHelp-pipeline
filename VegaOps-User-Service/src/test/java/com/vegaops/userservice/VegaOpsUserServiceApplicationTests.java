package com.vegaops.userservice;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class VegaOpsUserServiceApplicationTests {

    @Test
    void applicationClassExists() {
        assertDoesNotThrow(() -> Class.forName("com.vegaops.userservice.VegaOpsUserServiceApplication"));
    }

    @Test
    void mainMethodExists() throws Exception {
        var method = VegaOpsUserServiceApplication.class.getDeclaredMethod("main", String[].class);
        assertNotNull(method);
    }
}
