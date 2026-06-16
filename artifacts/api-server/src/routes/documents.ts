import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, documentsTable } from "@workspace/db";

const router = Router();

router.get("/documents", async (_req, res): Promise<void> => {
  const docs = await db.select().from(documentsTable).orderBy(desc(documentsTable.uploadedAt));
  res.json(docs.map(d => ({
    ...d,
    uploadedAt: d.uploadedAt.toISOString(),
  })));
});

router.post("/documents", async (req, res): Promise<void> => {
  const { name, type, content, size } = req.body as { name?: string; type?: string; content?: string; size?: number };
  if (!name || !content) {
    res.status(400).json({ error: "name and content are required" });
    return;
  }
  const [doc] = await db.insert(documentsTable).values({
    name,
    type: type ?? "text",
    content,
    size: size ?? content.length,
    status: "ready",
  }).returning();
  req.log.info({ docId: doc.id }, "Document uploaded");
  res.status(201).json({ ...doc, uploadedAt: doc.uploadedAt.toISOString() });
});

router.get("/documents/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  if (!doc) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  res.json({ ...doc, uploadedAt: doc.uploadedAt.toISOString() });
});

router.delete("/documents/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [doc] = await db.delete(documentsTable).where(eq(documentsTable.id, id)).returning();
  if (!doc) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
