import { pgTable, text, serial, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const resumesTable = pgTable("resumes", {
  id: serial("id").primaryKey(),
  candidateName: text("candidate_name").notNull(),
  jobTitle: text("job_title").notNull(),
  overallScore: real("overall_score").notNull(),
  skillsScore: real("skills_score"),
  experienceScore: real("experience_score"),
  projectsScore: real("projects_score"),
  educationScore: real("education_score"),
  strengths: text("strengths").notNull().default("[]"),
  weaknesses: text("weaknesses").notNull().default("[]"),
  recommendation: text("recommendation").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertResumeSchema = createInsertSchema(resumesTable).omit({ id: true, createdAt: true });
export type InsertResume = z.infer<typeof insertResumeSchema>;
export type Resume = typeof resumesTable.$inferSelect;
