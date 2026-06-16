import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, resumesTable } from "@workspace/db";
import { AnalyzeResumeBody, GetResumeParams, DeleteResumeParams } from "@workspace/api-zod";
import { openai } from "../lib/openai";

const router = Router();

function parseResume(r: typeof resumesTable.$inferSelect) {
  return {
    ...r,
    strengths: JSON.parse(r.strengths) as string[],
    weaknesses: JSON.parse(r.weaknesses) as string[],
    createdAt: r.createdAt.toISOString(),
  };
}

router.get("/resumes", async (_req, res): Promise<void> => {
  const resumes = await db.select().from(resumesTable).orderBy(desc(resumesTable.createdAt));
  res.json(resumes.map(parseResume));
});

router.post("/resumes", async (req, res): Promise<void> => {
  const parsed = AnalyzeResumeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { candidateName, resumeContent, jobDescription, jobTitle } = parsed.data;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1024,
    messages: [
      {
        role: "system",
        content: `You are an expert HR AI recruiter. Score this resume against the job description using this weighted criteria:
- Skills: 40%
- Experience: 30%  
- Projects: 20%
- Education: 10%

Respond in this exact JSON format:
{
  "overallScore": 85,
  "skillsScore": 88,
  "experienceScore": 82,
  "projectsScore": 90,
  "educationScore": 75,
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "weaknesses": ["weakness 1", "weakness 2"],
  "recommendation": "Strong candidate recommendation text"
}

All scores should be 0-100.`,
      },
      {
        role: "user",
        content: `Candidate: ${candidateName}\nJob Title: ${jobTitle ?? "Not specified"}\n\nJob Description:\n${jobDescription}\n\nResume:\n${resumeContent}`,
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

  const [record] = await db.insert(resumesTable).values({
    candidateName,
    jobTitle: jobTitle ?? "Not specified",
    overallScore: (data.overallScore as number) ?? 70,
    skillsScore: (data.skillsScore as number) ?? null,
    experienceScore: (data.experienceScore as number) ?? null,
    projectsScore: (data.projectsScore as number) ?? null,
    educationScore: (data.educationScore as number) ?? null,
    strengths: JSON.stringify(Array.isArray(data.strengths) ? data.strengths : []),
    weaknesses: JSON.stringify(Array.isArray(data.weaknesses) ? data.weaknesses : []),
    recommendation: (data.recommendation as string) ?? "Analysis complete",
  }).returning();

  req.log.info({ resumeId: record.id }, "Resume analyzed");
  res.status(201).json(parseResume(record));
});

router.get("/resumes/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = GetResumeParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [r] = await db.select().from(resumesTable).where(eq(resumesTable.id, parsed.data.id));
  if (!r) {
    res.status(404).json({ error: "Resume not found" });
    return;
  }
  res.json(parseResume(r));
});

router.delete("/resumes/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = DeleteResumeParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [r] = await db.delete(resumesTable).where(eq(resumesTable.id, parsed.data.id)).returning();
  if (!r) {
    res.status(404).json({ error: "Resume not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
