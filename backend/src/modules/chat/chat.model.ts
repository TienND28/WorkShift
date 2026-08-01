import mongoose, { Schema } from "mongoose";

export enum ConversationType {
  DIRECT = "DIRECT",
  GROUP = "GROUP",
  SUPPORT = "SUPPORT",
  APPLICATION = "APPLICATION",
}

export enum ConversationContextType {
  JOB_POSTING = "JOB_POSTING",
  APPLICATION = "APPLICATION",
  ORGANIZATION = "ORGANIZATION",
  SYSTEM = "SYSTEM",
}

export enum ConversationStatus {
  ACTIVE = "ACTIVE",
  ARCHIVED = "ARCHIVED",
}

export enum ConversationParticipantRole {
  WORKER = "WORKER",
  EMPLOYER = "EMPLOYER",
  ADMIN = "ADMIN",
  SUPPORT = "SUPPORT",
  MEMBER = "MEMBER",
}

export enum ChatMessageType {
  TEXT = "TEXT",
  JOB_SHARE = "JOB_SHARE",
  APPLICATION_SHARE = "APPLICATION_SHARE",
  SYSTEM = "SYSTEM",
}

export interface IConversation {
  _id: mongoose.Types.ObjectId;
  title?: string;
  type: ConversationType;
  contextType?: ConversationContextType;
  contextId?: mongoose.Types.ObjectId;
  participantIds: mongoose.Types.ObjectId[];
  createdBy: mongoose.Types.ObjectId;
  lastMessage?: string;
  lastMessageAt?: Date;
  lastMessageSenderId?: mongoose.Types.ObjectId;
  status: ConversationStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface IConversationParticipant {
  _id: mongoose.Types.ObjectId;
  conversationId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  role: ConversationParticipantRole;
  unreadCount: number;
  lastReadAt?: Date;
  joinedAt: Date;
  leftAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IChatMessage {
  _id: mongoose.Types.ObjectId;
  conversationId: mongoose.Types.ObjectId;
  senderId: mongoose.Types.ObjectId;
  content: string;
  type: ChatMessageType;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    title: { type: String, trim: true, maxlength: 160 },
    type: {
      type: String,
      enum: Object.values(ConversationType),
      required: true,
      default: ConversationType.DIRECT,
      index: true,
    },
    contextType: {
      type: String,
      enum: Object.values(ConversationContextType),
      index: true,
    },
    contextId: { type: Schema.Types.ObjectId, index: true },
    participantIds: [
      { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ],
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    lastMessage: { type: String, trim: true, maxlength: 2000 },
    lastMessageAt: { type: Date, index: true },
    lastMessageSenderId: { type: Schema.Types.ObjectId, ref: "User" },
    status: {
      type: String,
      enum: Object.values(ConversationStatus),
      default: ConversationStatus.ACTIVE,
      index: true,
    },
  },
  { timestamps: true, versionKey: false },
);

ConversationSchema.index({ participantIds: 1, lastMessageAt: -1 });
ConversationSchema.index({ type: 1, contextType: 1, contextId: 1 });

const ConversationParticipantSchema = new Schema<IConversationParticipant>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: Object.values(ConversationParticipantRole),
      default: ConversationParticipantRole.MEMBER,
      required: true,
    },
    unreadCount: { type: Number, default: 0, min: 0 },
    lastReadAt: { type: Date },
    joinedAt: { type: Date, default: Date.now },
    leftAt: { type: Date },
  },
  { timestamps: true, versionKey: false },
);

ConversationParticipantSchema.index(
  { conversationId: 1, userId: 1 },
  { unique: true },
);
ConversationParticipantSchema.index({ userId: 1, leftAt: 1, updatedAt: -1 });

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    type: {
      type: String,
      enum: Object.values(ChatMessageType),
      default: ChatMessageType.TEXT,
      required: true,
    },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true, versionKey: false },
);

ChatMessageSchema.index({ conversationId: 1, createdAt: -1 });

export const Conversation = mongoose.model<IConversation>(
  "Conversation",
  ConversationSchema,
);
export const ConversationParticipant =
  mongoose.model<IConversationParticipant>(
    "ConversationParticipant",
    ConversationParticipantSchema,
  );
export const ChatMessage = mongoose.model<IChatMessage>(
  "ChatMessage",
  ChatMessageSchema,
);
