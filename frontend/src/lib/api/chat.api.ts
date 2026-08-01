import { apiClient } from "@/lib/api/client";

export type ConversationType = "DIRECT" | "GROUP" | "SUPPORT" | "APPLICATION";
export type ConversationContextType =
  | "JOB_POSTING"
  | "APPLICATION"
  | "ORGANIZATION"
  | "SYSTEM";
export type ChatMessageType =
  | "TEXT"
  | "JOB_SHARE"
  | "APPLICATION_SHARE"
  | "SYSTEM";

export type ChatUser = {
  _id?: string;
  id?: string;
  fullName?: string;
  username?: string;
  email?: string;
  avatarUrl?: string | null;
};

export type Conversation = {
  _id: string;
  title?: string;
  type: ConversationType;
  contextType?: ConversationContextType;
  contextId?: string;
  participantIds: ChatUser[];
  createdBy: ChatUser;
  lastMessage?: string;
  lastMessageAt?: string;
  lastMessageSenderId?: ChatUser;
  status: "ACTIVE" | "ARCHIVED";
  createdAt: string;
  updatedAt: string;
};

export type ConversationParticipant = {
  _id: string;
  conversationId: string;
  userId: string;
  role: "WORKER" | "EMPLOYER" | "ADMIN" | "SUPPORT" | "MEMBER";
  unreadCount: number;
  lastReadAt?: string;
};

export type ConversationListItem = {
  conversation: Conversation;
  myParticipant?: ConversationParticipant;
};

export type ChatMessage = {
  _id: string;
  conversationId: string;
  senderId: ChatUser;
  content: string;
  type: ChatMessageType;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type CreateConversationPayload = {
  title?: string;
  type?: ConversationType;
  contextType?: ConversationContextType;
  contextId?: string;
  participantUserIds?: string[];
  initialMessage?: string;
};

export const chatApi = {
  listConversations() {
    return apiClient<ConversationListItem[]>("/chat/conversations");
  },

  createConversation(payload: CreateConversationPayload) {
    return apiClient<{ conversation: Conversation; created: boolean }>(
      "/chat/conversations",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },

  listMessages(conversationId: string) {
    return apiClient<ChatMessage[]>(
      `/chat/conversations/${conversationId}/messages?page=1&limit=50`,
    );
  },

  sendMessage(conversationId: string, content: string) {
    return apiClient<ChatMessage>(
      `/chat/conversations/${conversationId}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ content }),
      },
    );
  },

  markAsRead(conversationId: string) {
    return apiClient<ConversationParticipant>(
      `/chat/conversations/${conversationId}/read`,
      { method: "PATCH" },
    );
  },
};
