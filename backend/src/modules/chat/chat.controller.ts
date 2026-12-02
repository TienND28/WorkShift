import type { Request, Response, NextFunction } from "express";
import {
  sendCreated,
  sendPaginated,
  sendSuccess,
} from "../../shared/http/response/response.util.js";
import { chatService } from "./chat.service.js";
import type {
  CreateConversationInput,
  SendMessageInput,
  UpdateApplicationShiftsInput,
} from "./chat.schema.js";

export const ChatController = {
  async getConversations(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await chatService.getMyConversations(req.user!);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async createConversation(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await chatService.createConversation(
        req.user!,
        req.body as CreateConversationInput,
      );
      return sendCreated(res, result, "Tạo cuộc trò chuyện thành công");
    } catch (error) {
      next(error);
    }
  },

  async getMessages(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page);
      const limit = Number(req.query.limit);
      const conversationId = String(req.params.conversationId);
      const result = await chatService.getMessages(
        req.user!,
        conversationId,
        page,
        limit,
      );
      return sendPaginated(res, result.items, page, limit, result.total);
    } catch (error) {
      next(error);
    }
  },

  async sendMessage(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await chatService.createMessage(
        req.user!,
        String(req.params.conversationId),
        req.body as SendMessageInput,
      );
      return sendCreated(res, result, "Gửi tin nhắn thành công");
    } catch (error) {
      next(error);
    }
  },

  async markAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await chatService.markAsRead(
        req.user!,
        String(req.params.conversationId),
      );
      return sendSuccess(res, result, "Đã đánh dấu là đã đọc");
    } catch (error) {
      next(error);
    }
  },

  async handleMessageAction(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await chatService.handleMessageAction(
        req.user!,
        String(req.params.messageId),
        req.body.action as "SHORTLIST" | "ACCEPT" | "REJECT" | "CANCEL",
      );
      return sendSuccess(res, result, "Thao tác thành công");
    } catch (error) {
      next(error);
    }
  },

  async updateApplicationShifts(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { shiftIds } = req.body as UpdateApplicationShiftsInput;
      const result = await chatService.updateApplicationShifts(
        req.user!,
        String(req.params.messageId),
        shiftIds,
      );
      return sendSuccess(res, result, "Đã cập nhật ca ứng tuyển");
    } catch (error) {
      next(error);
    }
  },
};
