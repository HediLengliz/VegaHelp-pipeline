package com.vegaops.bitlockerservice;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class BitlockerServiceApplicationTests {

    @Test
    void applicationClassExists() {
        assertDoesNotThrow(() -> Class.forName("com.vegaops.bitlockerservice.BitlockerServiceApplication"));
    }

    @Test
    void mainMethodExists() throws Exception {
        var method = BitlockerServiceApplication.class.getDeclaredMethod("main", String[].class);
        assertNotNull(method);
    }
}
