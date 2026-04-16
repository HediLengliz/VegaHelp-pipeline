package com.vegaops.vegaopsidentityservice.dto.response;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class UserStatusResultTest {

    @Test
    void notFoundFactoryPopulatesFields() {
        UserStatusResult result = UserStatusResult.notFound("john");
        assertFalse(result.isFound());
        assertEquals("john", result.getUsername());
        assertTrue(result.isEnabled());
        assertNotNull(result.getErrorMessage());
    }

    @Test
    void errorFactoryPopulatesFields() {
        UserStatusResult result = UserStatusResult.error("john", "boom");
        assertFalse(result.isFound());
        assertEquals("boom", result.getError());
        assertEquals("boom", result.getErrorMessage());
    }
}
