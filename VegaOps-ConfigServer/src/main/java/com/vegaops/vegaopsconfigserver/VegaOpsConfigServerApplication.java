package com.vegaops.vegaopsconfigserver;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.config.server.EnableConfigServer;

@SpringBootApplication
@EnableConfigServer
public class VegaOpsConfigServerApplication {

    public static void main(String[] args) {
        SpringApplication.run(VegaOpsConfigServerApplication.class, args);
    }

}
