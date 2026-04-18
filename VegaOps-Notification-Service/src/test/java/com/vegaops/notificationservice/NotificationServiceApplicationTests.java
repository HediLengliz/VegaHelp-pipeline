package com.vegaops.notificationservice;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class NotificationServiceApplicationTests {

    @Test
    void applicationClassExists() {
        assertDoesNotThrow(() -> Class.forName("com.vegaops.notificationservice.NotificationServiceApplication"));
    }

    @Test
    void mainMethodExists() throws Exception {
        var method = NotificationServiceApplication.class.getDeclaredMethod("main", String[].class);
        assertNotNull(method);
    }
}
