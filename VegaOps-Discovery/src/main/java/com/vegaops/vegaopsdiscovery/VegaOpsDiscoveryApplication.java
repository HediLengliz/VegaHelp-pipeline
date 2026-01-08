package com.vegaops.vegaopsdiscovery;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;

@SpringBootApplication
@EnableEurekaServer

public class VegaOpsDiscoveryApplication {

    public static void main(String[] args) {
        SpringApplication.run(VegaOpsDiscoveryApplication.class, args);
    }

}
