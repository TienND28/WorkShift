import { Router } from "express";
import { JobPostingController } from "./job-posting.controller.js";

const router = Router();

// Get the public feed
router.get("/feed", JobPostingController.getFeed);

export default router;
