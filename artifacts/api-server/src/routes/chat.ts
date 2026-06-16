import { Router } from "express";
import { desc } from "drizzle-orm";
import { db, chatMessagesTable, documentsTable } from "@workspace/db";
import { AskDocumentBody } from "@workspace/api-zod";
import { openai } from "../lib/openai";

const router = Router();

router.post("/chat/ask", async (req, res): Promise<void> => {
  const parsed = AskDocumentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { question, documentIds } = parsed.data;

  // Fetch document context
  let context = "";
  const sources: string[] = [];
  if (documentIds && documentIds.length > 0) {
    const docs = await db.select().from(documentsTable);
    const selected = docs.filter(d => documentIds.includes(d.id));
    for (const doc of selected) {
      if (doc.content) {
        context += `\n\n--- Document: ${doc.name} ---\n${doc.content}`;
        sources.push(doc.name);
      }
    }
  } else {
    const allDocs = await db.select().from(documentsTable);
    for (const doc of allDocs.slice(0, 5)) {
      if (doc.content) {
        context += `\n\n--- Document: ${doc.name} ---\n${doc.content}`;
        sources.push(doc.name);
      }
    }
  }

  const systemPrompt = context
    ? `You are an enterprise AI assistant. Answer questions based on the following company documents. Always cite the document name when referencing specific information.\n\nDocuments:${context}`
    : `You are an enterprise AI assistant. Answer the user's question helpfully and professionally. No documents are currently uploaded.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1024,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: question },
    ],
  });

  const answer = completion.choices[0]?.message?.content ?? "I could not generate a response.";

  // Save to history
  await db.insert(chatMessagesTable).values([
    { role: "user", content: question },
    { role: "assistant", content: answer },
  ]);

  req.log.info("Chat answer generated");
  res.json({ answer, sources, question });
});

router.get("/chat/history", async (_req, res): Promise<void> => {
  const messages = await db.select().from(chatMessagesTable).orderBy(desc(chatMessagesTable.createdAt)).limit(100);
  res.json(messages.map(m => ({ ...m, createdAt: m.createdAt.toISOString() })));
});

export default router;
