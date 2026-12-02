import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../../shared/http/response/response.util.js";
import { applicationService } from "./application.service.js";

export const ApplicationController = {
  async listMine(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await applicationService.listForWorker(
        req.user!.userId,
        Number(req.query.page ?? 1),
        Number(req.query.limit ?? 10),
        req.query.status as never,
      );
      return sendSuccess(res, result, "Đã tải danh sách việc ứng tuyển.");
    } catch (error) {
      next(error);
    }
  },
};
