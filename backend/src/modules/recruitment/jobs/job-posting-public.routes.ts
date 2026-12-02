import { Router } from "express";
import { JobPostingController } from "./job-posting.controller.js";

const router = Router();

// Get the public feed
router.get("/feed", JobPostingController.getFeed);
router.get("/search", JobPostingController.searchFeed);
router.get("/:postingId", JobPostingController.getPublicDetail);

export default router;
