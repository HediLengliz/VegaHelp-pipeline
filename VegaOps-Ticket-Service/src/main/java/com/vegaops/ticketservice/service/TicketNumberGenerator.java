package com.vegaops.ticketservice.service;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class TicketNumberGenerator {
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final AtomicLong counter = new AtomicLong(System.currentTimeMillis() % 10000);
    private static String lastDate = "";

    public synchronized String generate() {
        String today = LocalDate.now().format(DATE_FORMAT);

        // Reset counter at the start of each day
        if (!today.equals(lastDate)) {
            counter.set(1);
            lastDate = today;
        }

        long sequence = counter.getAndIncrement();
        return String.format("TKT-%s-%04d", today, sequence);
    }

    public String generateSimple() {
        return "TKT" + String.format("%010d", counter.incrementAndGet());
    }
}
