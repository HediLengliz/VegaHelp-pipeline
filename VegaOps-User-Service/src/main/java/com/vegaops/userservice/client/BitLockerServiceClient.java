package com.vegaops.userservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

@FeignClient(name = "VegaOps-Bitlocker-Service", url = "${services.bitlocker.url:http://localhost:8086}")
public interface BitLockerServiceClient {

    @GetMapping("/bitlocker/stats/total")
    Long getTotalMachinesWithBitLocker();

    @GetMapping("/bitlocker/stats/enabled")
    Long getBitLockerEnabled();

    @GetMapping("/bitlocker/stats/disabled")
    Long getBitLockerDisabled();

    @GetMapping("/bitlocker/stats/keys-retrieved-today")
    Long getKeysRetrievedToday();

    @GetMapping("/bitlocker/stats/keys-retrieved-this-week")
    Long getKeysRetrievedThisWeek();
}
