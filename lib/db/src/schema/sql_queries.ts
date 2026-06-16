import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sqlQueriesTable = pgTable("sql_queries", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  sql: text("sql").notNull(),
  summary: text("summary").notNull(),
  results: text("results"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSqlQuerySchema = createInsertSchema(sqlQueriesTable).omit({ id: true, createdAt: true });
export type InsertSqlQuery = z.infer<typeof insertSqlQuerySchema>;
export type SqlQuery = typeof sqlQueriesTable.$inferSelect;
