package com.vegaops.notification.config;

import com.vegaops.notification.service.NoopSmsSender;
import com.vegaops.notification.service.SmsSender;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SmsSenderConfig {

    @Bean
    @ConditionalOnMissingBean(SmsSender.class)
    public SmsSender noopSmsSender() {
        return new NoopSmsSender();
    }
}
