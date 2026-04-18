package com.vegaops.asset;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class AssetServiceApplicationTests {

    @Test
    void applicationClassExists() {
        assertDoesNotThrow(() -> Class.forName("com.vegaops.asset.AssetServiceApplication"));
    }

    @Test
    void mainMethodExists() throws Exception {
        var method = AssetServiceApplication.class.getDeclaredMethod("main", String[].class);
        assertNotNull(method);
    }
}
