package com.homecare.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_AUTH_REQUESTS_PER_MIN = 60;
    private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String path = request.getRequestURI();
        if (path.startsWith("/api/v1/auth/")) {
            String clientIp = request.getRemoteAddr();
            long minuteBucket = System.currentTimeMillis() / 60_000L;
            String key = clientIp + ":" + minuteBucket;
            WindowCounter counter = counters.computeIfAbsent(key, k -> new WindowCounter());
            if (counter.count.incrementAndGet() > MAX_AUTH_REQUESTS_PER_MIN) {
                response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write("{\"success\":false,\"message\":\"Too many authentication requests. Please try again shortly.\"}");
                return;
            }
        }
        filterChain.doFilter(request, response);
    }

    private static class WindowCounter {
        final AtomicInteger count = new AtomicInteger(0);
    }
}
