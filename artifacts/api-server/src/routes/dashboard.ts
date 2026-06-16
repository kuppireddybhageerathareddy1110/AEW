import { Router } from "express";
import { desc, sql } from "drizzle-orm";
import { db, documentsTable, chatMessagesTable, sqlQueriesTable, meetingsTable, resumesTable, codeReviewsTable, researchJobsTable, workflowsTable } from "@workspace/db";

const router = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const [
    docCount, meetingCount, resumeCount, codeReviewCount,
    researchCount, workflowCount, chatCount, sqlCount,
    avgResume, avgCodeReview,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(documentsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(meetingsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(resumesTable),
    db.select({ count: sql<number>`count(*)::int` }).from(codeReviewsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(researchJobsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(workflowsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(chatMessagesTable),
    db.select({ count: sql<number>`count(*)::int` }).from(sqlQueriesTable),
    db.select({ avg: sql<number>`avg(overall_score)` }).from(resumesTable),
    db.select({ avg: sql<number>`avg(overall_score)` }).from(codeReviewsTable),
  ]);

  res.json({
    totalDocuments: docCount[0]?.count ?? 0,
    totalMeetings: meetingCount[0]?.count ?? 0,
    totalResumes: resumeCount[0]?.count ?? 0,
    totalCodeReviews: codeReviewCount[0]?.count ?? 0,
    totalResearchJobs: researchCount[0]?.count ?? 0,
    totalWorkflows: workflowCount[0]?.count ?? 0,
    totalChatMessages: chatCount[0]?.count ?? 0,
    totalSqlQueries: sqlCount[0]?.count ?? 0,
    avgResumeScore: avgResume[0]?.avg ?? null,
    avgCodeReviewScore: avgCodeReview[0]?.avg ?? null,
  });
});

router.get("/dashboard/activity", async (_req, res): Promise<void> => {
  const [docs, meetings, resumes, reviews, research, workflows, chats, sqls] = await Promise.all([
    db.select().from(documentsTable).orderBy(desc(documentsTable.uploadedAt)).limit(5),
    db.select().from(meetingsTable).orderBy(desc(meetingsTable.createdAt)).limit(5),
    db.select().from(resumesTable).orderBy(desc(resumesTable.createdAt)).limit(5),
    db.select().from(codeReviewsTable).orderBy(desc(codeReviewsTable.createdAt)).limit(5),
    db.select().from(researchJobsTable).orderBy(desc(researchJobsTable.createdAt)).limit(5),
    db.select().from(workflowsTable).orderBy(desc(workflowsTable.createdAt)).limit(5),
    db.select().from(chatMessagesTable).orderBy(desc(chatMessagesTable.createdAt)).limit(3),
    db.select().from(sqlQueriesTable).orderBy(desc(sqlQueriesTable.createdAt)).limit(3),
  ]);

  const activities = [
    ...docs.map(d => ({ id: d.id * 10 + 1, type: "document" as const, title: `Document uploaded: ${d.name}`, description: `${d.type} file, status: ${d.status}`, createdAt: d.uploadedAt.toISOString() })),
    ...meetings.map(m => ({ id: m.id * 10 + 2, type: "meeting" as const, title: `Meeting summarized: ${m.title}`, description: m.summary.slice(0, 80) + "...", createdAt: m.createdAt.toISOString() })),
    ...resumes.map(r => ({ id: r.id * 10 + 3, type: "resume" as const, title: `Resume analyzed: ${r.candidateName}`, description: `Score: ${r.overallScore.toFixed(0)}% for ${r.jobTitle}`, createdAt: r.createdAt.toISOString() })),
    ...reviews.map(r => ({ id: r.id * 10 + 4, type: "codereview" as const, title: `Code reviewed: ${r.title}`, description: `Language: ${r.language}${r.overallScore ? `, score: ${r.overallScore.toFixed(0)}%` : ""}`, createdAt: r.createdAt.toISOString() })),
    ...research.map(r => ({ id: r.id * 10 + 5, type: "research" as const, title: `Research: ${r.topic}`, description: `Status: ${r.status}, depth: ${r.depth}`, createdAt: r.createdAt.toISOString() })),
    ...workflows.map(w => ({ id: w.id * 10 + 6, type: "workflow" as const, title: `Workflow: ${w.command.slice(0, 50)}`, description: `Status: ${w.status}`, createdAt: w.createdAt.toISOString() })),
    ...chats.map(c => ({ id: c.id * 10 + 7, type: "chat" as const, title: `Chat message`, description: c.content.slice(0, 80), createdAt: c.createdAt.toISOString() })),
    ...sqls.map(s => ({ id: s.id * 10 + 8, type: "sql" as const, title: `SQL query`, description: s.question.slice(0, 80), createdAt: s.createdAt.toISOString() })),
  ];

  activities.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(activities.slice(0, 20));
});

router.get("/dashboard/usage", async (_req, res): Promise<void> => {
  const [chatCount, sqlCount, meetingCount, resumeCount, reviewCount, researchCount, workflowCount] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(chatMessagesTable),
    db.select({ count: sql<number>`count(*)::int` }).from(sqlQueriesTable),
    db.select({ count: sql<number>`count(*)::int` }).from(meetingsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(resumesTable),
    db.select({ count: sql<number>`count(*)::int` }).from(codeReviewsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(researchJobsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(workflowsTable),
  ]);

  const chat = chatCount[0]?.count ?? 0;
  const sqlQ = sqlCount[0]?.count ?? 0;
  const meetings = meetingCount[0]?.count ?? 0;
  const resumes = resumeCount[0]?.count ?? 0;
  const reviews = reviewCount[0]?.count ?? 0;
  const research = researchCount[0]?.count ?? 0;
  const workflows = workflowCount[0]?.count ?? 0;

  const totalRequests = chat + sqlQ + meetings + resumes + reviews + research + workflows;

  // Generate last 7 days mock usage data
  const recentDailyUsage = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return {
      date: d.toISOString().split("T")[0],
      count: Math.floor(Math.random() * 20) + (i === 6 ? totalRequests : 0),
    };
  });

  res.json({
    totalRequests,
    requestsByModule: {
      chat,
      sql: sqlQ,
      meetings,
      resumes,
      codereview: reviews,
      research,
      workflows,
    },
    recentDailyUsage,
  });
});

export default router;
