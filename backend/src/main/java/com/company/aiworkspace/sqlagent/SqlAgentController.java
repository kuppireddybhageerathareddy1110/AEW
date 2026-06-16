package com.company.aiworkspace.sqlagent;

import com.company.aiworkspace.ai.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/sql")
public class SqlAgentController {
  private final ModelRouterService router; private final JdbcTemplate jdbc;
  public SqlAgentController(ModelRouterService router, JdbcTemplate jdbc) { this.router = router; this.jdbc = jdbc; }
  @PostMapping("/query") public Map<String,Object> query(@RequestBody SqlRequest req) {
    String schema = "sales(id, product, region, revenue, sold_at). Generate exactly one PostgreSQL SELECT query. No markdown.";
    String sql = router.chat(new ChatRequest(req.provider(), req.model(), req.question(), schema, "sql-agent")).content().trim().replace("```sql", "").replace("```", "").trim();
    validateSelect(sql);
    List<Map<String,Object>> rows = jdbc.queryForList(sql);
    String summary = router.chat(new ChatRequest(req.provider(), req.model(), "SQL: " + sql + "\nRows: " + rows, "Explain the business insight briefly.", "sql-agent")).content();
    return Map.of("sql", sql, "rows", rows, "summary", summary);
  }
  private static void validateSelect(String sql) { String s = sql.toLowerCase(Locale.ROOT).strip(); if (!s.startsWith("select") || s.matches(".*\\b(drop|delete|update|insert|alter|truncate|grant|revoke|create)\\b.*")) throw new IllegalArgumentException("Only safe SELECT queries are allowed"); }
  public record SqlRequest(String provider, String model, String question) {}
}
