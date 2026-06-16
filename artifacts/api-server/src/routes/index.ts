import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import documentsRouter from "./documents";
import chatRouter from "./chat";
import sqlRouter from "./sql";
import meetingsRouter from "./meetings";
import resumesRouter from "./resumes";
import codeReviewRouter from "./codereview";
import researchRouter from "./research";
import workflowsRouter from "./workflows";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(documentsRouter);
router.use(chatRouter);
router.use(sqlRouter);
router.use(meetingsRouter);
router.use(resumesRouter);
router.use(codeReviewRouter);
router.use(researchRouter);
router.use(workflowsRouter);
router.use(dashboardRouter);

export default router;
