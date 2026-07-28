import { JwtPayload } from "jsonwebtoken";
import mongoose from "mongoose";
import {
  ChatMessage,
  ChatMessageType,
  Conversation,
  ConversationContextType,
  ConversationParticipant,
  ConversationParticipantRole,
} from "./chat.model.js";
import { ProfileType } from "../../common/enums/profileType.enum.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../../utils/errors.js";
import { CreateConversationInput } from "./chat.schema.js";
import { JobPosting } from "../recruitment/job/model/jobPosting.model.js";

const toObjectId = (value: string) => new mongoose.Types.ObjectId(value);
const uniqueIds = (value: string[]) =>
  Array.from(new Set(value.filter(Boolean)));

export class ChatService {
  private getRoleFromUser(user: JwtPayload): ConversationParticipantRole {
    if (user.isSystemAdmin) return ConversationParticipantRole.ADMIN;
    if (user.profileTypes.includes(ProfileType.EMPLOYER))
      return ConversationParticipantRole.EMPLOYER;
    if (user.profileTypes.includes(ProfileType.WORKER))
      return ConversationParticipantRole.WORKER;
    return ConversationParticipantRole.MEMBER;
  }

  private async assertParticipant(userId: string, conversationId: string) {
    const participant = await ConversationParticipant.findOne({
      conversationId: toObjectId(conversationId),
      userId: toObjectId(userId),
    });
    if (!participant) {
      throw new ForbiddenError(
        "Bạn không phải là thành viên của cuộc trò chuyện này"
      );
    }

    return participant;
  }

  private async resolveParticipants(
    user: JwtPayload,
    input: CreateConversationInput,
  ) {
    const participantIds = uniqueIds([
      user.userId,
      ...(input.participantUserIds || []),
    ]);

    if (
      input.contextType === ConversationContextType.JOB_POSTING &&
      input.contextId
    ) {
      const jobPosting = await JobPosting.findById(input.contextId);
      if (!jobPosting) throw new NotFoundError("Không tìm thấy tin tuyển dụng");

      participantIds.push(jobPosting.posterId.toString());
    }

    const finalParticipantIds = uniqueIds(participantIds);

    if (finalParticipantIds.length < 2) {
      throw new BadRequestError(
        "Cuộc trò chuyện phải có ít nhất hai người tham gia"
      );
    }

    return finalParticipantIds;
  }

  async getMyConversations(user: JwtPayload) {
    const participantions = await ConversationParticipant.find({
      userId: toObjectId(user.userId),
      leftAt: { $exists: false },
    }).select("conversationId unreadCount lastReadAt role");

    const conversationIds = participantions.map((item) => item.conversationId);
    const participationByConversation = new Map(
      participantions.map((item) => [item.conversationId.toString(), item]),
    );

    const conversations = await Conversation.find({
      _id: { $in: conversationIds },
    })
      .populate("participantIds", "fullName avatarUrl email")
      .populate("createdBy", "fullName avatarUrl email")
      .populate("lastMessageSenderId", "fullName avatarUrl email");

    return conversations.map((conversation) => ({
      conversation,
      myParticipation: participationByConversation.get(
        conversation._id.toString(),
      ),
    }));
  }

  private async createMessage(
    user: JwtPayload,
    conversationId: string,
    payload: {
      content: string;
      type: ChatMessageType;
      metadata?: Record<string, unknown>;
    },
  ) {
    const message = await ChatMessage.create({
      conversationId: toObjectId(conversationId),
      senderId: toObjectId(user.userId),
      content: payload.content,
      type: payload.type,
      ...(payload.metadata !== undefined ? { metadata: payload.metadata } : {}),
    });

    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message.content,
      lastMessageAt: message.createdAt,
      lastMessageSenderId: message.senderId,
    });

    return message;
  }

  async createConversation(user: JwtPayload, input: CreateConversationInput) {
    const participantIds = await this.resolveParticipants(user, input);

    const existingConversation =
      input.contextType && input.contextId
        ? await Conversation.findOne({
            contextType: input.contextType,
            contextId: input.contextId,
            participantIds: { $all: participantIds.map(toObjectId) },
          })
        : null;

    if (existingConversation) {
      return Conversation.findById(existingConversation._id)
        .populate("participantIds", "fullName avatarUrl email")
        .populate("createdBy", "fullName avatarUrl email");
    }

    const conversation = await Conversation.create({
      title: input.title ?? "Cuộc hội thoại mới",
      type: input.type,
      ...(input.contextType !== undefined
        ? { contextType: input.contextType }
        : {}),
      ...(input.contextId !== undefined
        ? { contextId: toObjectId(input.contextId) }
        : {}),
      participantIds: participantIds.map(toObjectId),
      createdBy: toObjectId(user.userId),
    });

    await ConversationParticipant.insertMany(
      participantIds.map((participantId) => ({
        conversationId: conversation._id,
        userId: toObjectId(participantId),
        role:
          participantId === user.userId
            ? this.getRoleFromUser(user)
            : ConversationParticipantRole.MEMBER,
      })),
    );

    if (
      input.contextType === ConversationContextType.JOB_POSTING &&
      input.contextId
    ) {
      const jobPosting = await JobPosting.findById(input.contextId).select(
        "title organizationId",
      );

      await this.createMessage(user, conversation._id.toString(), {
        content:
          input.initialMessage ||
          "Tôi quan tâm đến vị trí này và muốn trao đổi thêm.",
        type: ChatMessageType.JOB_SHARE,
        metadata: {
          jobPostingId: input.contextId,
          title: jobPosting?.title,
          organizationId: jobPosting?.organizationId?.toString(),
        },
      });
    } else if (input.initialMessage) {
      await this.createMessage(user, conversation._id.toString(), {
        content: input.initialMessage,
        type: ChatMessageType.TEXT,
      });
    }

    return Conversation.findById(conversation._id)
      .populate("participantIds", "fullName avatarUrl email")
      .populate("createdBy", "fullName avatarUrl email");
  }

  async sendMessage(
    user: JwtPayload,
    conversationId: string,
    payload: {
      text: string;
      type: ChatMessageType;
      metadata?: Record<string, unknown>;
    },
  ) {
    await this.assertParticipant(user.userId, conversationId);

    const message = await this.createMessage(user, conversationId, {
      content: payload.text,
      type: payload.type,
      metadata: payload.metadata,
    });

    await ConversationParticipant.updateMany(
      {
        conversationId: toObjectId(conversationId),
        userId: { $ne: toObjectId(user.userId) },
      },
      {
        $inc: { unreadCount: 1 },
      },
    );

    const populatedMessage = await ChatMessage.findById(message._id)
      .populate("senderId", "fullName avatarUrl email");

    const conversation = await Conversation.findById(conversationId).select("participantIds");
    const participantIds = conversation ? conversation.participantIds.map(id => id.toString()) : [];

    return {
      message: populatedMessage!,
      participantIds,
    };
  }

  async getMessages(
    user: JwtPayload,
    conversationId: string,
    page: number = 1,
    limit: number = 20,
  ) {
    await this.assertParticipant(user.userId, conversationId);

    const skip = (page - 1) * limit;

    const messages = await ChatMessage.find({
      conversationId: toObjectId(conversationId),
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("senderId", "fullName avatarUrl email");

    const total = await ChatMessage.countDocuments({
      conversationId: toObjectId(conversationId),
    });

    return {
      messages: messages.reverse(),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async markAsRead(user: JwtPayload, conversationId: string) {
    const participant = await ConversationParticipant.findOneAndUpdate(
      {
        conversationId: toObjectId(conversationId),
        userId: toObjectId(user.userId),
      },
      {
        $set: {
          unreadCount: 0,
          lastReadAt: new Date(),
        },
      },
      { new: true },
    );

    if (!participant) {
      throw new ForbiddenError(
        "Bạn không phải là thành viên của cuộc trò chuyện này"
      );
    }

    const conversation = await Conversation.findById(conversationId).select("participantIds");
    const participantIds = conversation ? conversation.participantIds.map(id => id.toString()) : [];

    return {
      participant,
      participantIds,
    };
  }

  async getConversationDetails(user: JwtPayload, conversationId: string) {
    await this.assertParticipant(user.userId, conversationId);

    const conversation = await Conversation.findById(conversationId)
      .populate("participantIds", "fullName avatarUrl email")
      .populate("createdBy", "fullName avatarUrl email")
      .populate("lastMessageSenderId", "fullName avatarUrl email");

    if (!conversation) {
      throw new NotFoundError("Không tìm thấy cuộc trò chuyện");
    }

    const myParticipation = await ConversationParticipant.findOne({
      conversationId: toObjectId(conversationId),
      userId: toObjectId(user.userId),
    });

    return {
      conversation,
      myParticipation,
    };
  }
}

export const chatService = new ChatService();
