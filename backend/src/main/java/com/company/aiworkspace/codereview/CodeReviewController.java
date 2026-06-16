package com.company.aiworkspace.codereview;

import com.company.aiworkspace.ai.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/pr")
public class CodeReviewController {
  private final ModelRouterService router;
  public CodeReviewController(ModelRouterService router) { this.router = router; }
  @PostMapping("/review") public ChatResponse review(@RequestBody ReviewRequest req) { return router.chat(new ChatRequest(req.provider(), req.model(), req.diff(), "Review this PR diff for security, performance, N+1 queries, bugs, code smells. Return severity and line-oriented suggestions.", "code-review")); }
  public record ReviewRequest(String provider, String model, String diff) {}
}
