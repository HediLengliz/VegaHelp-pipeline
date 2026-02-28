package com.vegaops.vegaopsidentityservice.integration.userservice.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class UserServiceResponse<T> {
    private boolean success;
    private String message;
    private T data;
}

