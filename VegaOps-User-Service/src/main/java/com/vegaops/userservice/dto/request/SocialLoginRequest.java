package com.vegaops.userservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SocialLoginRequest {

    @NotBlank(message = "Provider is required")
    private String provider; // google, microsoft

    @NotBlank(message = "Token or code is required")
    private String token; // This could be an ID token or an authorization code
}
