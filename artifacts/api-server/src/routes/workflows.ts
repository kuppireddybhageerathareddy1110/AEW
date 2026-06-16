import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, workflowsTable } from "@workspace/db";
import { CreateWorkflowBody, GetWorkflowParams } from "@workspace/api-zod";
import { openai } from "../lib/openai";
import { logger } from "../lib/logger";

const router = Router();

async function executeWorkflow(workflowId: number, command: string) {
  try {
    await db.update(workflowsTable).set({ status: "running" }).where(eq(workflowsTable.id, workflowId));

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 800,
      messages: [
        {
          role: "system",
          content: `You are a workflow automation AI. Break down the user's command into clear execution steps and simulate execution.

Respond in this exact JSON format:
{
  "steps": ["Step 1: ...", "Step 2: ...", "Step 3: ...", "Step 4: ..."],
  "result": "Brief description of what was accomplished",
  "logs": "Execution log with timestamps showing each step completed"
}`,
        },
        { role: "user", content: `Execute workflow: ${command}` },
      ],
      response_format: { type: "json_object" },
    });

    let data: Record<string, unknown> = {};
    try {
      data = JSON.parse(completion.choices[0]?.message?.content ?? "{}");
    } catch {
      data = {};
    }

    await db.update(workflowsTable).set({
      status: "completed",
      steps: JSON.stringify(Array.isArray(data.steps) ? data.steps : []),
      result: (data.result as string) ?? "Workflow completed",
      logs: (data.logs as string) ?? "Execution completed successfully",
      completedAt: new Date(),
    }).where(eq(workflowsTable.id, workflowId));

    logger.info({ workflowId }, "Workflow completed");
  } catch (err) {
    logger.error({ err, workflowId }, "Workflow failed");
    await db.update(workflowsTable).set({ status: "failed" }).where(eq(workflowsTable.id, workflowId));
  }
}

router.get("/workflows", async (_req, res): Promise<void> => {
  const flows = await db.select().from(workflowsTable).orderBy(desc(workflowsTable.createdAt));
  res.json(flows.map(f => ({
    ...f,
    steps: JSON.parse(f.steps) as string[],
    createdAt: f.createdAt.toISOString(),
    completedAt: f.completedAt?.toISOString() ?? null,
  })));
});

router.post("/workflows", async (req, res): Promise<void> => {
  const parsed = CreateWorkflowBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { command } = parsed.data;

  const [wf] = await db.insert(workflowsTable).values({
    command,
    status: "pending",
    steps: "[]",
  }).returning();

  executeWorkflow(wf.id, command).catch(err => {
    logger.error({ err }, "Workflow execution error");
  });

  req.log.info({ workflowId: wf.id }, "Workflow created");
  res.status(201).json({
    ...wf,
    steps: [],
    createdAt: wf.createdAt.toISOString(),
    completedAt: null,
  });
});

router.get("/workflows/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = GetWorkflowParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [wf] = await db.select().from(workflowsTable).where(eq(workflowsTable.id, parsed.data.id));
  if (!wf) {
    res.status(404).json({ error: "Workflow not found" });
    return;
  }
  res.json({
    ...wf,
    steps: JSON.parse(wf.steps) as string[],
    createdAt: wf.createdAt.toISOString(),
    completedAt: wf.completedAt?.toISOString() ?? null,
  });
});

export default router;
