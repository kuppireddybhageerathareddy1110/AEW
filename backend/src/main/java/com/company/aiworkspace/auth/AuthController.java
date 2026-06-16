package com.company.aiworkspace.auth;

import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
  @PostMapping("/login") public Map<String,String> login(@RequestBody LoginRequest req) { return Map.of("token", "dev-token-" + UUID.randomUUID(), "role", "ADMIN", "username", req.username()); }
  public record LoginRequest(String username, String password) {}
}
