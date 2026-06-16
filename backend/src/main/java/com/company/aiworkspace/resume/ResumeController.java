package com.company.aiworkspace.resume;

import com.company.aiworkspace.ai.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/resume")
public class ResumeController {
  private final ModelRouterService router;
  public ResumeController(ModelRouterService router) { this.router = router; }
  @PostMapping("/screen") public ChatResponse screen(@RequestBody ResumeRequest req) { return router.chat(new ChatRequest(req.provider(), req.model(), "JD:\n" + req.jobDescription() + "\nResume:\n" + req.resumeText(), "Score candidate using Skills 40%, Experience 30%, Projects 20%, Education 10%. Return JSON.", "resume")); }
  public record ResumeRequest(String provider, String model, String jobDescription, String resumeText) {}
}
