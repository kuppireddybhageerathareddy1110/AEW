import { pgTable, text, serial, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const codeReviewsTable = pgTable("code_reviews", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  language: text("language").notNull(),
  prUrl: text("pr_url"),
  summary: text("summary").notNull(),
  overallScore: real("overall_score"),
  issues: text("issues").notNull().default("[]"),
  suggestions: text("suggestions").notNull().default("[]"),
  securityIssues: text("security_issues").notNull().default("[]"),
  performanceIssues: text("performance_issues").notNull().default("[]"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCodeReviewSchema = createInsertSchema(codeReviewsTable).omit({ id: true, createdAt: true });
export type InsertCodeReview = z.infer<typeof insertCodeReviewSchema>;
export type CodeReview = typeof codeReviewsTable.$inferSelect;
