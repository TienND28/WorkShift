import { z } from "zod";
import { objectIdSchema } from "../../common/schemas/objectId.schema.js";
import {
  ChatMessageType,
  ConversationContextType,
  ConversationType,
} from "./chat.model.js";

export const createConversationSchema = z.object({
  body: z.object({
    title: z
      .string()
      .trim()
      .min(1, "Tiêu đề không được để trống")
      .max(160, "Tiêu đề tối đa 160 ký tự")
      .optional(),
    type: z
      .enum([
        ConversationType.DIRECT,
        ConversationType.GROUP,
        ConversationType.SUPPORT,
        ConversationType.APPLICATION,
      ])
      .default(ConversationType.DIRECT),
    contextType: z
      .enum([
        ConversationContextType.JOB_POSTING,
        ConversationContextType.APPLICATION,
        ConversationContextType.ORGANIZATION,
        ConversationContextType.SYSTEM,
      ])
      .optional(),
    contextId: objectIdSchema.optional(),
    participantUserIds: z.array(objectIdSchema).default([]),
    initialMessage: z
      .string()
      .trim()
      .min(1, "Tin nhắn không được để trống")
      .max(2000, "Tin nhắn tối đa 2000 ký tự")
      .optional(),
  }),
});

export const conversationIdParamSchema = z.object({
  params: z.object({
    conversationId: objectIdSchema,
  }),
});

export const listMessagesSchema = z.object({
  params: z.object({
    conversationId: objectIdSchema,
  }),
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  }),
});

export const sendMessageSchema = z.object({
  params: z.object({
    conversationId: objectIdSchema,
  }),
  body: z.object({
    content: z
      .string()
      .trim()
      .min(1, "Tin nhắn không được để trống")
      .max(2000, "Tin nhắn tối đa 2000 ký tự"),
    type: z
      .enum([
        ChatMessageType.TEXT,
        ChatMessageType.JOB_SHARE,
        ChatMessageType.APPLICATION_SHARE,
        ChatMessageType.SYSTEM,
      ])
      .default(ChatMessageType.TEXT),
    metadata: z.record(z.string(), z.unknown()).optional(),
  }),
});

export type CreateConversationInput = z.infer<
  typeof createConversationSchema
>["body"];
export type SendMessageInput = z.infer<typeof sendMessageSchema>["body"];
