package com.vegaops.vegaopsidentityservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class VegaOpsIdentityServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(VegaOpsIdentityServiceApplication.class, args);
    }

}
