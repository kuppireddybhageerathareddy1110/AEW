package com.company.aiworkspace.ai;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiController {
  private final ModelRouterService router;
  public AiController(ModelRouterService router) { this.router = router; }
  @PostMapping("/chat") public ChatResponse chat(@Valid @RequestBody ChatRequest request) { return router.chat(request); }
}
