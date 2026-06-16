import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, codeReviewsTable } from "@workspace/db";
import { CreateCodeReviewBody, GetCodeReviewParams, DeleteCodeReviewParams } from "@workspace/api-zod";
import { openai } from "../lib/openai";

const router = Router();

function parseReview(r: typeof codeReviewsTable.$inferSelect) {
  return {
    ...r,
    issues: JSON.parse(r.issues) as string[],
    suggestions: JSON.parse(r.suggestions) as string[],
    securityIssues: JSON.parse(r.securityIssues) as string[],
    performanceIssues: JSON.parse(r.performanceIssues) as string[],
    createdAt: r.createdAt.toISOString(),
  };
}

router.get("/codereview", async (_req, res): Promise<void> => {
  const reviews = await db.select().from(codeReviewsTable).orderBy(desc(codeReviewsTable.createdAt));
  res.json(reviews.map(parseReview));
});

router.post("/codereview", async (req, res): Promise<void> => {
  const parsed = CreateCodeReviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { title, code, language, prUrl, description } = parsed.data;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1500,
    messages: [
      {
        role: "system",
        content: `You are an expert code reviewer. Analyze the provided code and return a detailed review.

Respond in this exact JSON format:
{
  "summary": "Overall assessment in 2-3 sentences",
  "overallScore": 85,
  "issues": ["issue 1", "issue 2"],
  "suggestions": ["suggestion 1", "suggestion 2"],
  "securityIssues": ["security issue 1"],
  "performanceIssues": ["performance issue 1"]
}

Score is 0-100. Be specific and actionable.`,
      },
      {
        role: "user",
        content: `Title: ${title}\nLanguage: ${language}${description ? `\nDescription: ${description}` : ""}\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\``,
      },
    ],
    response_format: { type: "json_object" },
  });

  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(completion.choices[0]?.message?.content ?? "{}");
  } catch {
    data = {};
  }

  const [record] = await db.insert(codeReviewsTable).values({
    title,
    language,
    prUrl: prUrl ?? null,
    summary: (data.summary as string) ?? "Code review complete",
    overallScore: (data.overallScore as number) ?? null,
    issues: JSON.stringify(Array.isArray(data.issues) ? data.issues : []),
    suggestions: JSON.stringify(Array.isArray(data.suggestions) ? data.suggestions : []),
    securityIssues: JSON.stringify(Array.isArray(data.securityIssues) ? data.securityIssues : []),
    performanceIssues: JSON.stringify(Array.isArray(data.performanceIssues) ? data.performanceIssues : []),
  }).returning();

  req.log.info({ reviewId: record.id }, "Code review created");
  res.status(201).json(parseReview(record));
});

router.get("/codereview/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = GetCodeReviewParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [r] = await db.select().from(codeReviewsTable).where(eq(codeReviewsTable.id, parsed.data.id));
  if (!r) {
    res.status(404).json({ error: "Code review not found" });
    return;
  }
  res.json(parseReview(r));
});

router.delete("/codereview/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = DeleteCodeReviewParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [r] = await db.delete(codeReviewsTable).where(eq(codeReviewsTable.id, parsed.data.id)).returning();
  if (!r) {
    res.status(404).json({ error: "Code review not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
