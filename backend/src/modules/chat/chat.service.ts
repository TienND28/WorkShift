import mongoose from "mongoose";
import { ProfileType } from "../../common/enums/profileType.enum.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../../utils/errors.js";
import type { JwtPayload } from "../../utils/jwt.js";
import { JobPosting } from "../recruitment/job/model/jobPosting.model.js";
import {
  ChatMessage,
  ChatMessageType,
  Conversation,
  ConversationContextType,
  ConversationParticipant,
  ConversationParticipantRole,
} from "./chat.model.js";
import type {
  CreateConversationInput,
  SendMessageInput,
} from "./chat.schema.js";

const toObjectId = (id: string) => new mongoose.Types.ObjectId(id);
const uniqueIds = (ids: string[]) => Array.from(new Set(ids.filter(Boolean)));

export class ChatService {
  private getRoleFromUser(user: JwtPayload): ConversationParticipantRole {
    if (user.isSystemAdmin) return ConversationParticipantRole.ADMIN;
    if (user.profileTypes.includes(ProfileType.EMPLOYER)) {
      return ConversationParticipantRole.EMPLOYER;
    }
    if (user.profileTypes.includes(ProfileType.WORKER)) {
      return ConversationParticipantRole.WORKER;
    }
    return ConversationParticipantRole.MEMBER;
  }

  private async assertParticipant(userId: string, conversationId: string) {
    const participant = await ConversationParticipant.findOne({
      conversationId,
      userId,
      leftAt: { $exists: false },
    });

    if (!participant) {
      throw new ForbiddenError("Bạn không có quyền truy cập cuộc trò chuyện này");
    }

    return participant;
  }

  private async resolveParticipantIds(
    user: JwtPayload,
    input: CreateConversationInput,
  ) {
    const participantIds = [user.userId, ...input.participantUserIds];

    if (
      input.contextType === ConversationContextType.JOB_POSTING &&
      input.contextId
    ) {
      const jobPosting = await JobPosting.findById(input.contextId);
      if (!jobPosting) {
        throw new NotFoundError("Không tìm thấy tin tuyển dụng");
      }
      participantIds.push(jobPosting.posterId.toString());
    }

    const finalIds = uniqueIds(participantIds);
    if (finalIds.length < 2) {
      throw new BadRequestError("Cuộc trò chuyện cần ít nhất 2 người tham gia");
    }

    return finalIds;
  }

  async getMyConversations(user: JwtPayload) {
    const participations = await ConversationParticipant.find({
      userId: user.userId,
      leftAt: { $exists: false },
    }).select("conversationId unreadCount lastReadAt role");

    const participationByConversation = new Map(
      participations.map((item) => [item.conversationId.toString(), item]),
    );

    const conversations = await Conversation.find({
      _id: { $in: participations.map((item) => item.conversationId) },
    })
      .populate("participantIds", "fullName username avatarUrl email")
      .populate("createdBy", "fullName username avatarUrl email")
      .populate("lastMessageSenderId", "fullName username avatarUrl email")
      .sort({ lastMessageAt: -1, updatedAt: -1 });

    return conversations.map((conversation) => ({
      conversation,
      myParticipant: participationByConversation.get(
        conversation._id.toString(),
      ),
    }));
  }

  async createConversation(user: JwtPayload, input: CreateConversationInput) {
    const participantIds = await this.resolveParticipantIds(user, input);
    const participantObjectIds = participantIds.map(toObjectId);

    const existingConversation =
      input.contextType && input.contextId
        ? await Conversation.findOne({
            contextType: input.contextType,
            contextId: input.contextId,
            participantIds: { $all: participantObjectIds },
          })
        : null;

    if (existingConversation) {
      return existingConversation
        .populate("participantIds", "fullName username avatarUrl email")
        .then((conversation) => ({
          conversation,
          created: false,
        }));
    }

    const conversationPayload: Record<string, unknown> = {
      type: input.type,
      participantIds: participantObjectIds,
      createdBy: toObjectId(user.userId),
    };

    if (input.title) conversationPayload.title = input.title;
    if (input.contextType) conversationPayload.contextType = input.contextType;
    if (input.contextId) conversationPayload.contextId = toObjectId(input.contextId);

    const conversation = await Conversation.create(conversationPayload);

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

    const populated = await Conversation.findById(conversation._id)
      .populate("participantIds", "fullName username avatarUrl email")
      .populate("createdBy", "fullName username avatarUrl email");

    return {
      conversation: populated,
      created: true,
    };
  }

  async getMessages(
    user: JwtPayload,
    conversationId: string,
    page: number,
    limit: number,
  ) {
    await this.assertParticipant(user.userId, conversationId);

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      ChatMessage.find({ conversationId })
        .populate("senderId", "fullName username avatarUrl email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ChatMessage.countDocuments({ conversationId }),
    ]);

    return {
      items: items.reverse(),
      total,
    };
  }

  async createMessage(
    user: JwtPayload,
    conversationId: string,
    input: SendMessageInput,
  ) {
    await this.assertParticipant(user.userId, conversationId);

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      throw new NotFoundError("Không tìm thấy cuộc trò chuyện");
    }

    const messagePayload: Record<string, unknown> = {
      conversationId: toObjectId(conversationId),
      senderId: toObjectId(user.userId),
      content: input.content,
      type: input.type,
    };

    if (input.metadata) messagePayload.metadata = input.metadata;

    const message = await ChatMessage.create(messagePayload);

    conversation.lastMessage = input.content;
    conversation.lastMessageAt = message.createdAt;
    conversation.lastMessageSenderId = toObjectId(user.userId);
    await conversation.save();

    await ConversationParticipant.updateMany(
      {
        conversationId,
        userId: { $ne: toObjectId(user.userId) },
        leftAt: { $exists: false },
      },
      { $inc: { unreadCount: 1 } },
    );

    return message.populate("senderId", "fullName username avatarUrl email");
  }

  async markAsRead(user: JwtPayload, conversationId: string) {
    const participant = await this.assertParticipant(user.userId, conversationId);
    participant.unreadCount = 0;
    participant.lastReadAt = new Date();
    await participant.save();
    return participant;
  }
}

export const chatService = new ChatService();
