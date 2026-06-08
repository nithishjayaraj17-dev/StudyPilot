import { Router, type IRouter } from "express";
import healthRouter from "./health";
import chaptersRouter from "./chapters";

const router: IRouter = Router();

router.use(healthRouter);
router.use(chaptersRouter);

export default router;
