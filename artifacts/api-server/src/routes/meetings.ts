import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, meetingsTable } from "@workspace/db";
import { CreateMeetingBody, GetMeetingParams, DeleteMeetingParams } from "@workspace/api-zod";
import { openai } from "../lib/openai";

const router = Router();

function parseMeeting(m: typeof meetingsTable.$inferSelect) {
  return {
    ...m,
    actionItems: JSON.parse(m.actionItems) as string[],
    decisions: JSON.parse(m.decisions) as string[],
    createdAt: m.createdAt.toISOString(),
  };
}

router.get("/meetings", async (_req, res): Promise<void> => {
  const meetings = await db.select().from(meetingsTable).orderBy(desc(meetingsTable.createdAt));
  res.json(meetings.map(parseMeeting));
});

router.post("/meetings", async (req, res): Promise<void> => {
  const parsed = CreateMeetingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { title, transcript, participants } = parsed.data;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1024,
    messages: [
      {
        role: "system",
        content: `You are an expert meeting analyst. Analyze the meeting transcript and extract key information.

Respond in this exact JSON format:
{
  "summary": "2-3 sentence executive summary",
  "actionItems": ["action 1", "action 2", ...],
  "decisions": ["decision 1", "decision 2", ...]
}`,
      },
      { role: "user", content: `Meeting: ${title}\n\nTranscript:\n${transcript}` },
    ],
    response_format: { type: "json_object" },
  });

  let summary = "";
  let actionItems: string[] = [];
  let decisions: string[] = [];

  try {
    const data = JSON.parse(completion.choices[0]?.message?.content ?? "{}");
    summary = data.summary ?? "Meeting summary";
    actionItems = Array.isArray(data.actionItems) ? data.actionItems : [];
    decisions = Array.isArray(data.decisions) ? data.decisions : [];
  } catch {
    summary = "Meeting summarized";
  }

  const [meeting] = await db.insert(meetingsTable).values({
    title,
    transcript,
    summary,
    actionItems: JSON.stringify(actionItems),
    decisions: JSON.stringify(decisions),
    participants,
  }).returning();

  req.log.info({ meetingId: meeting.id }, "Meeting created");
  res.status(201).json(parseMeeting(meeting));
});

router.get("/meetings/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = GetMeetingParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [meeting] = await db.select().from(meetingsTable).where(eq(meetingsTable.id, parsed.data.id));
  if (!meeting) {
    res.status(404).json({ error: "Meeting not found" });
    return;
  }
  res.json(parseMeeting(meeting));
});

router.delete("/meetings/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = DeleteMeetingParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [m] = await db.delete(meetingsTable).where(eq(meetingsTable.id, parsed.data.id)).returning();
  if (!m) {
    res.status(404).json({ error: "Meeting not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
