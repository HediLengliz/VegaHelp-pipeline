package com.vegaops.userservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableJpaAuditing
@EnableCaching
@EnableFeignClients
@org.springframework.scheduling.annotation.EnableAsync
public class VegaOpsUserServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(VegaOpsUserServiceApplication.class, args);
    }
}
