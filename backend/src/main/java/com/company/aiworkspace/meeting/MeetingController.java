package com.company.aiworkspace.meeting;

import com.company.aiworkspace.ai.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/meetings")
public class MeetingController {
  private final ModelRouterService router;
  public MeetingController(ModelRouterService router) { this.router = router; }
  @PostMapping("/summarize") public ChatResponse summarize(@RequestBody MeetingRequest req) { return router.chat(new ChatRequest(req.provider(), req.model(), req.transcript(), "Return JSON with summary, action_items, decisions, owners.", "meeting")); }
  public record MeetingRequest(String provider, String model, String transcript) {}
}
