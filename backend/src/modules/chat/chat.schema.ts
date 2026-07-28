import {z} from "zod"
import { objectIdSchema } from "../../common/schemas/objectId.schema.js"
import { ChatMessageType, ConversationContextType, ConversationType } from "./chat.model.js"

export const createConversationSchema = z.object({
    body: z.object({
        title: z.string().min(1).max(160, "Title must be at most 160 characters long").optional(),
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
        initialMessage: z.string().min(1).max(2000, "Initial message must be at most 2000 characters long").optional(),
    })
})

export const conversationIdParamSchema = z.object({
    params: z.object({
        conversationId: objectIdSchema,
    })
})

export const listMessagesSchema = z.object({
    params: z.object({
        conversationId: objectIdSchema,
    }),
    query: z.object({
        page: z.number().int().min(1).default(1),
        limit: z.number().int().min(1).max(100).default(20),
    })
})

export const sendMessageSchema = z.object({
    params: z.object({
        conversationId: objectIdSchema,
    }),
    body: z.object({
        text: z.string().min(1).max(2000, "Message must be at most 2000 characters long"),
        type: z
        .enum([
            ChatMessageType.TEXT,
            ChatMessageType.JOB_SHARE,
            ChatMessageType.APPLICATION_SHARE,
            ChatMessageType.SYSTEM,
        ])
        .default(ChatMessageType.TEXT),
        metadata: z.record(z.string(), z.unknown()).optional(),
    })
})

export type CreateConversationInput = z.infer<typeof createConversationSchema>["body"];
export type ConversationIdParam = z.infer<typeof conversationIdParamSchema>["params"];