# AEW Testing Cheatsheet

Start stack:

```bash
cp .env.example .env
docker compose up --build
```

Chat through router:

```bash
curl -s http://localhost:8080/api/ai/chat -H 'Content-Type: application/json' -d '{"provider":"groq","model":"llama-3.1-70b-versatile","prompt":"Say hello","module":"chat"}' | jq
```

RAG ask:

```bash
curl -s http://localhost:8080/api/chat/ask -H 'Content-Type: application/json' -d '{"provider":"openai","model":"gpt-4o-mini","question":"What is the leave policy?"}' | jq
```

SQL agent:

```bash
curl -s http://localhost:8080/api/sql/query -H 'Content-Type: application/json' -d '{"provider":"openai","model":"gpt-4o-mini","question":"Show revenue by region"}' | jq
```

Dashboard:

```bash
curl -s http://localhost:8080/api/dashboard/metrics | jq
```
