package com.vegaops.notification.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@ConditionalOnMissingBean(SmsSender.class)
public class NoopSmsSender implements SmsSender {

    @Override
    public void sendSms(String toPhoneNumber, String content) {
        log.info("SMS disabled (no sender configured). Would have sent to {}: {}", toPhoneNumber, content);
    }
}
