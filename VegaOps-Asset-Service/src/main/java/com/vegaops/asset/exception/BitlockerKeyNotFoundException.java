package com.vegaops.asset.exception;

public class BitlockerKeyNotFoundException extends RuntimeException {

    public BitlockerKeyNotFoundException(String message) {
        super(message);
    }

    public BitlockerKeyNotFoundException(String message, Throwable cause) {
        super(message, cause);
    }
}

