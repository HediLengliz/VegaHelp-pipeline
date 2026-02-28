package com.vegaops.auditservice.exception;
// Custom exception for handling cases where an audit record is not found
public class AuditNotFoundException extends  RuntimeException {
    public AuditNotFoundException(String message) {
        super(message);
    }
}
