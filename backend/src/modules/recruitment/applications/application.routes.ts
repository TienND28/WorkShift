import { Router } from "express";
import { ValidationPipe } from "../../../shared/validation/validation.pipe.js";
import { authenticate } from "../../../shared/http/middleware/auth.js";
import { ApplicationController } from "./application.controller.js";
import { listMyApplicationsSchema } from "./application.schema.js";

const router = Router();
router.use(authenticate);
router.get(
  "/mine",
  ValidationPipe(listMyApplicationsSchema),
  ApplicationController.listMine,
);
export default router;
