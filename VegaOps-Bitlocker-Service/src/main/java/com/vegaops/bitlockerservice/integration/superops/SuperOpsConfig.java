package com.vegaops.bitlockerservice.integration.superops;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "integration.superops")
@Getter
@Setter
public class SuperOpsConfig {

    private boolean enabled;
    private String apiUrl;
    private String apiKey;
    private String subdomain;
    private String dcAssetId;
    private int timeout = 120;
    private Scripts scripts = new Scripts();

    @Getter
    @Setter
    public static class Scripts {
        private String getBitlockerKey;
        private String getBitlockerStatus;
        private String enableBitlocker;
        private String disableBitlocker;
    }
}
