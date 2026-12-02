import { z } from "zod";
import { idSchema } from "../../shared/schemas/id.schema.js";
import {
  ChatMessageType,
  ConversationContextType,
  ConversationType,
} from "./chat.types.js";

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
    contextId: idSchema.optional(),
    participantUserIds: z.array(idSchema).default([]),
    initialMessage: z
      .string()
      .trim()
      .min(1, "Tin nhắn không được để trống")
      .max(2000, "Tin nhắn tối đa 2000 ký tự")
      .optional(),
    shiftIds: z.array(z.string()).optional(),
  }),
});

export const conversationIdParamSchema = z.object({
  params: z.object({
    conversationId: idSchema,
  }),
});

export const listMessagesSchema = z.object({
  params: z.object({
    conversationId: idSchema,
  }),
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  }),
});

export const sendMessageSchema = z.object({
  params: z.object({
    conversationId: idSchema,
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

export const messageActionSchema = z.object({
  params: z.object({
    messageId: idSchema,
  }),
  body: z.object({
    action: z.enum(["SHORTLIST", "ACCEPT", "REJECT", "CANCEL"]),
  }),
});

export const updateApplicationShiftsSchema = z.object({
  params: z.object({
    messageId: idSchema,
  }),
  body: z.object({
    shiftIds: z.array(idSchema).min(1, "Bạn cần chọn ít nhất một ca làm việc"),
  }),
});

export type CreateConversationInput = z.infer<
  typeof createConversationSchema
>["body"];
export type SendMessageInput = z.infer<typeof sendMessageSchema>["body"];
export type UpdateApplicationShiftsInput = z.infer<
  typeof updateApplicationShiftsSchema
>["body"];
