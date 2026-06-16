package com.company.aiworkspace.dashboard;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
  private final JdbcTemplate jdbc;
  public DashboardController(JdbcTemplate jdbc) { this.jdbc = jdbc; }
  @GetMapping("/metrics") public Map<String,Object> metrics() {
    return Map.of(
      "totalAiRequests", jdbc.queryForObject("SELECT count(*) FROM ai_request_logs", Long.class),
      "failedRequests", jdbc.queryForObject("SELECT count(*) FROM ai_request_logs WHERE success=false", Long.class),
      "byProvider", jdbc.queryForList("SELECT provider, count(*) requests, avg(latency_ms) avg_latency_ms FROM ai_request_logs GROUP BY provider ORDER BY requests DESC")
    );
  }
}
