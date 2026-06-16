# Architecture

```text
React UI
  ↓ REST
Spring Boot API
  ↓
ModelRouterService
  ├─ OpenAI-compatible adapter
  ├─ Gemini adapter
  ├─ Groq OpenAI-compatible adapter
  ├─ Anthropic adapter
  └─ Ollama local adapter
  ↓
Business modules: RAG, SQL Agent, Meeting, Resume, Code Review, Research, Workflow
  ↓
PostgreSQL + pgvector + Flyway
```

## Provider routing contract

Every AI request can carry:

```json
{"provider":"gemini","model":"gemini-1.5-flash","prompt":"..."}
```

If omitted, backend uses `AI_DEFAULT_PROVIDER` and `AI_DEFAULT_MODEL`.

## Secrets

Do not commit API keys. Use `.env`, Kubernetes `aew-secrets`, and GitHub Actions repository secrets.
