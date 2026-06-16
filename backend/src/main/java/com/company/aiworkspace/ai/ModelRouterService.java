package com.company.aiworkspace.ai;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@Service
public class ModelRouterService {
  private final WebClient webClient = WebClient.builder().build();
  private final JdbcTemplate jdbcTemplate;

  @Value("${app.ai.default-provider}") String defaultProvider;
  @Value("${app.ai.default-model}") String defaultModel;
  @Value("${app.ai.providers.openai.base-url}") String openAiBaseUrl;
  @Value("${app.ai.providers.openai.api-key}") String openAiKey;
  @Value("${app.ai.providers.openai.chat-path}") String openAiPath;
  @Value("${app.ai.providers.groq.base-url}") String groqBaseUrl;
  @Value("${app.ai.providers.groq.api-key}") String groqKey;
  @Value("${app.ai.providers.groq.chat-path}") String groqPath;
  @Value("${app.ai.providers.gemini.base-url}") String geminiBaseUrl;
  @Value("${app.ai.providers.gemini.api-key}") String geminiKey;
  @Value("${app.ai.providers.anthropic.base-url}") String anthropicBaseUrl;
  @Value("${app.ai.providers.anthropic.api-key}") String anthropicKey;
  @Value("${app.ai.providers.anthropic.chat-path}") String anthropicPath;
  @Value("${app.ai.providers.ollama.base-url}") String ollamaBaseUrl;
  @Value("${app.ai.providers.ollama.chat-path}") String ollamaPath;

  public ModelRouterService(JdbcTemplate jdbcTemplate) { this.jdbcTemplate = jdbcTemplate; }

  public ChatResponse chat(ChatRequest request) {
    String provider = blank(request.provider()) ? defaultProvider : request.provider().toLowerCase();
    String model = blank(request.model()) ? defaultModel : request.model();
    long start = System.currentTimeMillis();
    try {
      String content = switch (provider) {
        case "openai" -> openAiCompatible(openAiBaseUrl, openAiPath, openAiKey, model, request.system(), request.prompt());
        case "groq" -> openAiCompatible(groqBaseUrl, groqPath, groqKey, model, request.system(), request.prompt());
        case "gemini" -> gemini(model, request.system(), request.prompt());
        case "anthropic", "claude" -> anthropic(model, request.system(), request.prompt());
        case "ollama" -> ollama(model, request.system(), request.prompt());
        default -> throw new IllegalArgumentException("Unsupported provider: " + provider);
      };
      long latency = System.currentTimeMillis() - start;
      log(provider, model, module(request), latency, true);
      return new ChatResponse(provider, model, content, latency);
    } catch (RuntimeException ex) {
      log(provider, model, module(request), System.currentTimeMillis() - start, false);
      throw ex;
    }
  }

  private String openAiCompatible(String baseUrl, String path, String key, String model, String system, String prompt) {
    requireKey(key, "OpenAI-compatible");
    Map<String, Object> body = Map.of(
      "model", model,
      "messages", List.of(Map.of("role", "system", "content", blank(system) ? "You are a helpful enterprise AI assistant." : system), Map.of("role", "user", "content", prompt)),
      "temperature", 0.2
    );
    JsonNode json = webClient.post().uri(baseUrl + path).header(HttpHeaders.AUTHORIZATION, "Bearer " + key)
      .bodyValue(body).retrieve().bodyToMono(JsonNode.class).timeout(Duration.ofSeconds(90)).block();
    return json.path("choices").path(0).path("message").path("content").asText();
  }

  private String gemini(String model, String system, String prompt) {
    requireKey(geminiKey, "Gemini");
    String url = geminiBaseUrl + "/models/" + model + ":generateContent?key=" + geminiKey;
    Map<String, Object> body = Map.of("contents", List.of(Map.of("parts", List.of(Map.of("text", (blank(system) ? "" : system + "\n\n") + prompt)))));
    JsonNode json = webClient.post().uri(url).bodyValue(body).retrieve().bodyToMono(JsonNode.class).timeout(Duration.ofSeconds(90)).block();
    return json.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText();
  }

  private String anthropic(String model, String system, String prompt) {
    requireKey(anthropicKey, "Anthropic");
    Map<String, Object> body = Map.of("model", model, "max_tokens", 2048, "system", blank(system) ? "You are a helpful enterprise AI assistant." : system, "messages", List.of(Map.of("role", "user", "content", prompt)));
    JsonNode json = webClient.post().uri(anthropicBaseUrl + anthropicPath)
      .header("x-api-key", anthropicKey).header("anthropic-version", "2023-06-01")
      .bodyValue(body).retrieve().bodyToMono(JsonNode.class).timeout(Duration.ofSeconds(90)).block();
    return json.path("content").path(0).path("text").asText();
  }

  private String ollama(String model, String system, String prompt) {
    Map<String, Object> body = Map.of("model", model, "stream", false, "messages", List.of(Map.of("role", "system", "content", blank(system) ? "You are a helpful enterprise AI assistant." : system), Map.of("role", "user", "content", prompt)));
    JsonNode json = webClient.post().uri(ollamaBaseUrl + ollamaPath).bodyValue(body).retrieve().bodyToMono(JsonNode.class).timeout(Duration.ofSeconds(90)).block();
    return json.path("message").path("content").asText();
  }

  private void log(String provider, String model, String module, long latency, boolean success) {
    try { jdbcTemplate.update("INSERT INTO ai_request_logs(provider, model, module, latency_ms, success) VALUES (?,?,?,?,?)", provider, model, module, latency, success); } catch (Exception ignored) {}
  }
  private static boolean blank(String s) { return s == null || s.isBlank(); }
  private static void requireKey(String key, String provider) { if (blank(key)) throw new IllegalStateException(provider + " API key is not configured"); }
  private static String module(ChatRequest r) { return blank(r.module()) ? "chat" : r.module(); }
}
