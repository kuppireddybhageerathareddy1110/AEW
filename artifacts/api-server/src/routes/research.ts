import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, researchJobsTable } from "@workspace/db";
import { CreateResearchJobBody, GetResearchJobParams, DeleteResearchJobParams } from "@workspace/api-zod";
import { openai } from "../lib/openai";
import { logger } from "../lib/logger";

const router = Router();

async function runResearchPipeline(jobId: number, topic: string, depth: string) {
  try {
    // Phase 1: Research
    await db.update(researchJobsTable).set({ status: "researching" }).where(eq(researchJobsTable.id, jobId));

    const researchCompletion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 1000,
      messages: [
        {
          role: "system",
          content: "You are a research agent. Find and compile key facts, data points, and insights about the given topic.",
        },
        { role: "user", content: `Research topic: ${topic}\nDepth: ${depth}\n\nProvide comprehensive findings.` },
      ],
    });
    const findings = researchCompletion.choices[0]?.message?.content ?? "";

    // Phase 2: Fact check
    await db.update(researchJobsTable).set({ status: "fact_checking", findings }).where(eq(researchJobsTable.id, jobId));

    const factCheckCompletion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 500,
      messages: [
        {
          role: "system",
          content: "You are a fact-checking agent. Review the research findings and identify what is well-supported, uncertain, or potentially inaccurate.",
        },
        { role: "user", content: `Fact check these findings about "${topic}":\n\n${findings}` },
      ],
    });
    const factChecked = factCheckCompletion.choices[0]?.message?.content ?? "";

    // Phase 3: Summarize
    await db.update(researchJobsTable).set({ status: "summarizing", factChecked }).where(eq(researchJobsTable.id, jobId));

    const summaryCompletion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 800,
      messages: [
        {
          role: "system",
          content: "You are a summarizer agent. Create a concise, structured summary with key takeaways.",
        },
        {
          role: "user",
          content: `Summarize research on "${topic}".\n\nFindings: ${findings}\n\nFact check: ${factChecked}`,
        },
      ],
    });
    const summary = summaryCompletion.choices[0]?.message?.content ?? "";

    // Phase 4: Final report
    const reportCompletion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 1200,
      messages: [
        {
          role: "system",
          content: "You are a report writer. Produce a professional, well-structured final report with sections for Overview, Key Findings, Analysis, Risks/Challenges, and Recommendations.",
        },
        {
          role: "user",
          content: `Write a final report on: ${topic}\n\nResearch: ${findings}\n\nFact check: ${factChecked}\n\nSummary: ${summary}`,
        },
      ],
    });
    const finalReport = reportCompletion.choices[0]?.message?.content ?? "";

    await db.update(researchJobsTable).set({
      status: "completed",
      summary,
      finalReport,
      completedAt: new Date(),
    }).where(eq(researchJobsTable.id, jobId));

    logger.info({ jobId }, "Research job completed");
  } catch (err) {
    logger.error({ err, jobId }, "Research job failed");
    await db.update(researchJobsTable).set({ status: "failed" }).where(eq(researchJobsTable.id, jobId));
  }
}

router.get("/research", async (_req, res): Promise<void> => {
  const jobs = await db.select().from(researchJobsTable).orderBy(desc(researchJobsTable.createdAt));
  res.json(jobs.map(j => ({
    ...j,
    createdAt: j.createdAt.toISOString(),
    completedAt: j.completedAt?.toISOString() ?? null,
  })));
});

router.post("/research", async (req, res): Promise<void> => {
  const parsed = CreateResearchJobBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { topic, depth } = parsed.data;

  const [job] = await db.insert(researchJobsTable).values({
    topic,
    depth: depth ?? "standard",
    status: "pending",
  }).returning();

  // Run pipeline asynchronously
  runResearchPipeline(job.id, topic, depth ?? "standard").catch(err => {
    logger.error({ err }, "Research pipeline error");
  });

  req.log.info({ jobId: job.id }, "Research job started");
  res.status(201).json({
    ...job,
    createdAt: job.createdAt.toISOString(),
    completedAt: job.completedAt?.toISOString() ?? null,
  });
});

router.get("/research/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = GetResearchJobParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [job] = await db.select().from(researchJobsTable).where(eq(researchJobsTable.id, parsed.data.id));
  if (!job) {
    res.status(404).json({ error: "Research job not found" });
    return;
  }
  res.json({ ...job, createdAt: job.createdAt.toISOString(), completedAt: job.completedAt?.toISOString() ?? null });
});

router.delete("/research/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = DeleteResearchJobParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [j] = await db.delete(researchJobsTable).where(eq(researchJobsTable.id, parsed.data.id)).returning();
  if (!j) {
    res.status(404).json({ error: "Research job not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
