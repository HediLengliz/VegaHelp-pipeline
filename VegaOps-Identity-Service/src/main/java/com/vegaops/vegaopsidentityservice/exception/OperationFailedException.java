package com.vegaops.vegaopsidentityservice.exception;

public class OperationFailedException extends RuntimeException {
    public OperationFailedException(String operation, String reason) {
        super("Operation '" + operation + "' failed: " + reason);
    }
}
