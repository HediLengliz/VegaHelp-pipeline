package com.vegaops.ticketservice;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class TicketServiceApplicationTests {

    @Test
    void applicationClassExists() {
        assertDoesNotThrow(() -> Class.forName("com.vegaops.ticketservice.TicketServiceApplication"));
    }

    @Test
    void mainMethodExists() throws Exception {
        var method = TicketServiceApplication.class.getDeclaredMethod("main", String[].class);
        assertNotNull(method);
    }
}
