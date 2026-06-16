package com.company.aiworkspace.workflow;

import com.company.aiworkspace.ai.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/workflow")
public class WorkflowController {
  private final ModelRouterService router;
  public WorkflowController(ModelRouterService router) { this.router = router; }
  @PostMapping("/run") public ChatResponse run(@RequestBody WorkflowRequest req) { return router.chat(new ChatRequest(req.provider(), req.model(), req.goal(), "Plan autonomous workflow steps. Available tools: queryDatabase(sql), generatePdf(markdown), sendEmail(to, subject, body). Return executable plan JSON.", "workflow")); }
  public record WorkflowRequest(String provider, String model, String goal) {}
}
