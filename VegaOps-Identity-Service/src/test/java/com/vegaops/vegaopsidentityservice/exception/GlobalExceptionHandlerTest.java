package com.vegaops.vegaopsidentityservice.exception;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.core.MethodParameter;

import java.lang.reflect.Method;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GlobalExceptionHandlerTest {
    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void handlesUserNotFound() {
        var response = handler.handleUserNotFound(new UserNotFoundException("u1"));
        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertEquals(404, response.getBody().get("status"));
    }

    @Test
    void handlesOperationFailedAndGeneral() {
        var opResponse = handler.handleOperationFailed(new OperationFailedException("TEST_OP", "failed"));
        var genResponse = handler.handleGeneral(new RuntimeException("boom"));
        assertEquals(500, opResponse.getBody().get("status"));
        assertEquals(500, genResponse.getBody().get("status"));
    }

    @Test
    void handlesValidation() throws Exception {
        DummyRequest dummy = new DummyRequest();
        BeanPropertyBindingResult bindingResult = new BeanPropertyBindingResult(dummy, "dummy");
        bindingResult.addError(new FieldError("dummy", "name", "must not be blank"));
        Method method = GlobalExceptionHandlerTest.class.getDeclaredMethod("dummyMethod", DummyRequest.class);
        MethodParameter methodParameter = new MethodParameter(method, 0);
        MethodArgumentNotValidException ex = new MethodArgumentNotValidException(methodParameter, bindingResult);

        var response = handler.handleValidation(ex);
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("Validation Failed", response.getBody().get("error"));
        Map<?, ?> details = (Map<?, ?>) response.getBody().get("details");
        assertTrue(details.containsKey("name"));
    }

    private void dummyMethod(DummyRequest req) {}

    private static class DummyRequest {
        @SuppressWarnings("unused")
        private String name;
    }
}
