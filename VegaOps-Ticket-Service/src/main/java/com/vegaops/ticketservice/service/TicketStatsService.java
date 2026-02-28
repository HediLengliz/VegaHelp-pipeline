package com.vegaops.ticketservice.service;

import com.vegaops.ticketservice.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TicketStatsService {

    private final TicketRepository ticketRepository;

    public Long getTotalTicketsCount() {
        return ticketRepository.count();
    }

    public Map<String, Long> getTicketsByStatus() {
        return ticketRepository.findAll()
                .stream()
                .collect(Collectors.groupingBy(
                        ticket -> ticket.getStatus().name(),
                        Collectors.counting()));
    }

    public Map<String, Long> getTicketsByPriority() {
        return ticketRepository.findAll()
                .stream()
                .collect(Collectors.groupingBy(
                        ticket -> ticket.getPriority().name(),
                        Collectors.counting()));
    }

    public Map<String, Long> getTicketsByCategory() {
        return ticketRepository.findAll()
                .stream()
                .filter(ticket -> ticket.getCategory() != null)
                .collect(Collectors.groupingBy(
                        ticket -> ticket.getCategory().name(),
                        Collectors.counting()));
    }

    public Long getTicketsCreatedToday() {
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        return ticketRepository.findAll()
                .stream()
                .filter(ticket -> ticket.getCreatedAt().isAfter(startOfDay))
                .count();
    }

    public Long getTicketsResolvedThisWeek() {
        LocalDateTime startOfWeek = LocalDate.now().minusDays(LocalDate.now().getDayOfWeek().getValue() - 1)
                .atStartOfDay();
        return ticketRepository.findAll()
                .stream()
                .filter(ticket -> ticket.getResolvedAt() != null && ticket.getResolvedAt().isAfter(startOfWeek))
                .count();
    }

    public Map<String, Object> getTicketsTimeline(int days) {
        LocalDateTime startDate = LocalDateTime.now().minusDays(days);

        Map<LocalDate, Long> dailyCounts = ticketRepository.findAll()
                .stream()
                .filter(ticket -> ticket.getCreatedAt().isAfter(startDate))
                .collect(Collectors.groupingBy(
                        ticket -> ticket.getCreatedAt().toLocalDate(),
                        Collectors.counting()));

        // Fill in missing dates with 0
        Map<String, Long> timeline = new LinkedHashMap<>();
        for (int i = days - 1; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            timeline.put(date.toString(), dailyCounts.getOrDefault(date, 0L));
        }

        Map<String, Object> result = new HashMap<>();
        result.put("timeline", timeline);
        result.put("period", "daily");
        result.put("days", days);

        return result;
    }
}
