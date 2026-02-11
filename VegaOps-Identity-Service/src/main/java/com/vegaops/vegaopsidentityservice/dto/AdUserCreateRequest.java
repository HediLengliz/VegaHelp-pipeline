package com.vegaops.vegaopsidentityservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdUserCreateRequest {
    private String username;
    private String email;
    private String displayName;
}
