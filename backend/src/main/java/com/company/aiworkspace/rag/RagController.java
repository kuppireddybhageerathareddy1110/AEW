package com.company.aiworkspace.rag;

import com.company.aiworkspace.ai.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class RagController {
  private final ModelRouterService router;
  public RagController(ModelRouterService router) { this.router = router; }
  @PostMapping("/documents/upload") public Map<String,Object> upload(@RequestParam MultipartFile file) { return Map.of("filename", file.getOriginalFilename(), "status", "accepted", "note", "Wire this to PdfDocumentReader + PgVectorStore for production ingestion"); }
  @PostMapping("/chat/ask") public ChatResponse ask(@RequestBody AskRequest req) { return router.chat(new ChatRequest(req.provider(), req.model(), req.question(), "Answer with enterprise RAG citations when context is supplied.", "rag")); }
  public record AskRequest(String provider, String model, String question) {}
}
