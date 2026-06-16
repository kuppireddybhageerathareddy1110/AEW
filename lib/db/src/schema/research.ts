import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const researchJobsTable = pgTable("research_jobs", {
  id: serial("id").primaryKey(),
  topic: text("topic").notNull(),
  depth: text("depth").notNull().default("standard"),
  status: text("status").notNull().default("pending"),
  findings: text("findings"),
  factChecked: text("fact_checked"),
  summary: text("summary"),
  finalReport: text("final_report"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const insertResearchJobSchema = createInsertSchema(researchJobsTable).omit({ id: true, createdAt: true });
export type InsertResearchJob = z.infer<typeof insertResearchJobSchema>;
export type ResearchJob = typeof researchJobsTable.$inferSelect;
