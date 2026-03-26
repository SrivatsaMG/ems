import { Router, type IRouter } from "express";
import healthRouter from "./health";
import citizensRouter from "./citizens";
import eventsRouter from "./events";
import candidatesRouter from "./candidates";
import votesRouter from "./votes";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(citizensRouter);
router.use(eventsRouter);
router.use(candidatesRouter);
router.use(votesRouter);
router.use(adminRouter);

export default router;
