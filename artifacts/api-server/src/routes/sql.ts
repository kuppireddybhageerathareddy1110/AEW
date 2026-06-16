import { Router } from "express";
import { desc } from "drizzle-orm";
import { db, sqlQueriesTable } from "@workspace/db";
import { RunSqlQueryBody } from "@workspace/api-zod";
import { openai } from "../lib/openai";

const router = Router();

// Simulated schema for demo SQL agent
const DEMO_SCHEMA = `
Tables:
- sales(id, product_name, quantity, amount, region, sale_date)
- employees(id, name, department, salary, hire_date, manager_id)
- products(id, name, category, price, stock_quantity)
- orders(id, customer_id, product_id, quantity, total_amount, order_date, status)
- customers(id, name, email, company, created_at)
`;

function isSafeQuery(sql: string): boolean {
  const upper = sql.toUpperCase();
  const dangerous = ["DROP", "DELETE", "UPDATE", "INSERT", "ALTER", "TRUNCATE", "CREATE", "GRANT", "REVOKE"];
  return !dangerous.some(kw => upper.includes(kw));
}

router.post("/sql/query", async (req, res): Promise<void> => {
  const parsed = RunSqlQueryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { question } = parsed.data;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 512,
    messages: [
      {
        role: "system",
        content: `You are a SQL expert. Given a database schema and a natural language question, generate a safe SELECT-only SQL query and a business summary of what the results would show. 

Database schema:
${DEMO_SCHEMA}

Respond in this exact JSON format:
{"sql": "SELECT ...", "summary": "This query shows..."}

Rules:
- Only generate SELECT queries
- Never use DROP, DELETE, UPDATE, INSERT, ALTER, or TRUNCATE
- Make the SQL realistic and relevant to the question`,
      },
      { role: "user", content: question },
    ],
    response_format: { type: "json_object" },
  });

  let sql = "";
  let summary = "";
  try {
    const parsed2 = JSON.parse(completion.choices[0]?.message?.content ?? "{}");
    sql = parsed2.sql ?? "SELECT 1";
    summary = parsed2.summary ?? "Query generated successfully";
  } catch {
    sql = "SELECT 1";
    summary = "Unable to parse query response";
  }

  if (!isSafeQuery(sql)) {
    res.status(400).json({ error: "Only SELECT queries are permitted" });
    return;
  }

  // Store mock results since we don't have a real target DB
  const mockResults = JSON.stringify([
    { note: "This is a demo. Results would appear here when connected to a real database." }
  ]);

  const [record] = await db.insert(sqlQueriesTable).values({
    question,
    sql,
    summary,
    results: mockResults,
  }).returning();

  req.log.info("SQL query generated");
  res.json({ ...record, createdAt: record.createdAt.toISOString() });
});

router.get("/sql/history", async (_req, res): Promise<void> => {
  const queries = await db.select().from(sqlQueriesTable).orderBy(desc(sqlQueriesTable.createdAt)).limit(50);
  res.json(queries.map(q => ({ ...q, createdAt: q.createdAt.toISOString() })));
});

export default router;
