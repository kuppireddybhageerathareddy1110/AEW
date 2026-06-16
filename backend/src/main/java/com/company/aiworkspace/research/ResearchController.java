package com.company.aiworkspace.research;

import com.company.aiworkspace.ai.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/research")
public class ResearchController {
  private final ModelRouterService router;
  public ResearchController(ModelRouterService router) { this.router = router; }
  @PostMapping("/run") public ChatResponse run(@RequestBody ResearchRequest req) { return router.chat(new ChatRequest(req.provider(), req.model(), req.topic(), "Act as Researcher, FactChecker, Summarizer, and Writer. Produce a verified enterprise report with risks and recommendations.", "research")); }
  public record ResearchRequest(String provider, String model, String topic) {}
}
