import { Router } from "express";
import { ValidationPipe } from "../../common/pipes/validation.pipe.js";
import { authenticate } from "../../middleware/auth.js";
import { ChatController } from "./chat.controller.js";
import {
  conversationIdParamSchema,
  createConversationSchema,
  listMessagesSchema,
  sendMessageSchema,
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

export default router;
