import { Router } from "express";
import { ValidationPipe } from "../../shared/validation/validation.pipe.js";
import { authenticate } from "../../shared/http/middleware/auth.js";
import { ChatController } from "./chat.controller.js";
import {
  conversationIdParamSchema,
  createConversationSchema,
  listMessagesSchema,
  messageActionSchema,
  sendMessageSchema,
  updateApplicationShiftsSchema,
} from "./chat.schema.js";

const router = Router();

router.use(authenticate);

router.get("/conversations", ChatController.getConversations);

router.post(
  "/conversations",
  ValidationPipe(createConversationSchema),
  ChatController.createConversation,
);

router.get(
  "/conversations/:conversationId/messages",
  ValidationPipe(listMessagesSchema),
  ChatController.getMessages,
);

router.post(
  "/conversations/:conversationId/messages",
  ValidationPipe(sendMessageSchema),
  ChatController.sendMessage,
);

router.patch(
  "/conversations/:conversationId/read",
  ValidationPipe(conversationIdParamSchema),
  ChatController.markAsRead,
);

router.post(
  "/messages/:messageId/action",
  ValidationPipe(messageActionSchema),
  ChatController.handleMessageAction,
);

router.patch(
  "/messages/:messageId/shifts",
  ValidationPipe(updateApplicationShiftsSchema),
  ChatController.updateApplicationShifts,
);

export default router;
