package com.vegaops.notificationservice;

import com.vegaops.notification.NotificationServiceApplication;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class NotificationServiceApplicationTests {

    @Test
    void applicationClassExists() {
        assertDoesNotThrow(() -> Class.forName("com.vegaops.notification.NotificationServiceApplication"));
    }

    @Test
    void mainMethodExists() throws Exception {
        var method = NotificationServiceApplication.class.getDeclaredMethod("main", String[].class);
        assertNotNull(method);
    }
}
