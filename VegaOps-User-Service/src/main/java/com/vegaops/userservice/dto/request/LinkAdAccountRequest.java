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
public class LinkAdAccountRequest {

    @NotBlank(message = "AD username (samAccountName) is required")
    private String adUsername;
}
