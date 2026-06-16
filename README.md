# AI Enterprise Workspace (AEW)

Enterprise AI platform scaffold with Spring Boot 3.3, Spring AI-style provider routing, PostgreSQL/pgvector, JWT-ready API layer, React UI, Docker, Kubernetes manifests, and GitHub Actions CI.

## Modules

- RAG document chat
- SQL analytics agent
- Meeting summarizer
- Resume screening
- Code review assistant
- Multi-agent research
- Workflow automation
- Admin dashboard
- Multi-model router: OpenAI, Gemini, Groq, Anthropic, Ollama-compatible endpoints

## Quick start

```bash
cp .env.example .env
# edit API keys

docker compose up --build
```

Frontend: http://localhost:5173
Backend: http://localhost:8080/swagger-ui/index.html

## Local backend

```bash
cd backend
./mvnw spring-boot:run
```

## Local frontend

```bash
cd frontend
npm ci
npm run dev
```

## Kubernetes

```bash
kubectl create namespace aew
kubectl -n aew create secret generic aew-secrets \
  --from-literal=openai-api-key="$OPENAI_API_KEY" \
  --from-literal=gemini-api-key="$GEMINI_API_KEY" \
  --from-literal=groq-api-key="$GROQ_API_KEY" \
  --from-literal=anthropic-api-key="$ANTHROPIC_API_KEY" \
  --from-literal=jwt-secret="$JWT_SECRET" \
  --from-literal=postgres-password="postgres"

kubectl apply -n aew -f k8s/
```

## API examples

```bash
curl -X POST http://localhost:8080/api/ai/chat \
  -H 'Content-Type: application/json' \
  -d '{"provider":"openai","model":"gpt-4o-mini","prompt":"Explain AEW in one sentence"}'
```
