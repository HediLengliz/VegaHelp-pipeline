package com.vegaops.notification.service;

// Simple abstraction for sending SMS. We provide a default no-op implementation so the Notification Service can boot ev...
public interface SmsSender {

    void sendSms(String toPhoneNumber, String content);

}
