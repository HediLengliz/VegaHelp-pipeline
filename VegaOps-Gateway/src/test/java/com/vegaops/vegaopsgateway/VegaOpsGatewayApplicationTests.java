package com.vegaops.vegaopsgateway;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(properties = {
        "spring.kafka.bootstrap-servers=localhost:9092",
        "spring.kafka.listener.auto-startup=false",
        "spring.cloud.config.enabled=false"
})
@ActiveProfiles("test")
class VegaOpsGatewayApplicationTests {

    @Test
    void contextLoads() {
    }

}
