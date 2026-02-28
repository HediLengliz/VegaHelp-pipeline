package com.vegaops.auditservice.util;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.UUID;

public class AuditUtils {
    private AuditUtils() {
        // Utility class
    }

    //Generate a correlation ID
    public static String generateCorrelationId() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 16);
    }

    //Get client IP address from request
    public static String getClientIpAddress() {
        try {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes == null) return null;

            HttpServletRequest request = attributes.getRequest();
            return getClientIpAddress(request);
        } catch (Exception e) {
            return null;
        }
    }

    //Get client IP address from HttpServletRequest
    public static String getClientIpAddress(HttpServletRequest request) {
        String[] headerNames = {
                "X-Forwarded-For",
                "X-Real-IP",
                "Proxy-Client-IP",
                "WL-Proxy-Client-IP",
                "HTTP_X_FORWARDED_FOR",
                "HTTP_X_FORWARDED",
                "HTTP_X_CLUSTER_CLIENT_IP",
                "HTTP_CLIENT_IP",
                "HTTP_FORWARDED_FOR",
                "HTTP_FORWARDED",
                "HTTP_VIA",
                "REMOTE_ADDR"
        };

        for (String header : headerNames) {
            String ip = request.getHeader(header);
            if (ip != null && !ip.isEmpty() && !"unknown".equalsIgnoreCase(ip)) {
                // Handle multiple IPs in X-Forwarded-For
                if (ip.contains(",")) {
                    ip = ip.split(",")[0].trim();
                }
                return ip;
            }
        }

        return request.getRemoteAddr();
    }

    //Get user agent from request
    public static String getUserAgent() {
        try {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes == null) return null;

            HttpServletRequest request = attributes.getRequest();
            return request.getHeader("User-Agent");
        } catch (Exception e) {
            return null;
        }
    }

    //Sanitize string for logging (remove sensitive data)
    public static String sanitize(String input) {
        if (input == null) return null;

        // Remove potential passwords
        input = input.replaceAll("(?i)password[\"']?\\s*[:=]\\s*[\"']?[^\"',\\s}]+", "password=***");

        // Remove potential tokens
        input = input.replaceAll("(?i)token[\"']?\\s*[:=]\\s*[\"']?[^\"',\\s}]+", "token=***");

        // Remove potential API keys
        input = input.replaceAll("(?i)api[_-]?key[\"']?\\s*[:=]\\s*[\"']?[^\"',\\s}]+", "apiKey=***");

        return input;
    }

    //Truncate string to max length
    public static String truncate(String input, int maxLength) {
        if (input == null) return null;
        if (input.length() <= maxLength) return input;
        return input.substring(0, maxLength - 3) + "...";
    }
}
