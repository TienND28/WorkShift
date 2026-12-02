import { createHash } from "node:crypto";
import { z } from "zod";
import { db, transaction } from "../../infrastructure/database/index.js";
import { BadRequestError, ForbiddenError } from "../../shared/utils/errors.js";
import type { JwtPayload } from "../../shared/utils/jwt.js";
import {
  applicationInclude,
  applicationService,
  createApplication,
} from "../recruitment/applications/application.service.js";
import { formatShift } from "../recruitment/jobs/job-posting.service.js";
import type {
  CreateConversationInput,
  SendMessageInput,
} from "./chat.schema.js";
const publicUser = {
  id: true,
  fullName: true,
  username: true,
  avatarUrl: true,
  email: true,
} as const;
const conversationInclude = {
  participants: {
    where: { leftAt: null },
    include: { user: { select: publicUser } },
  },
  creator: { select: publicUser },
  lastMessageSender: { select: publicUser },
} as const;
const messageInclude = {
  sender: { select: publicUser },
  application: { include: applicationInclude },
} as const;
const userDto = (u: any) => (u ? { ...u, _id: u.id } : null);
const conversationDto = (c: any) => ({
  ...c,
  _id: c.id,
  participantIds: c.participants.map((p: any) => userDto(p.user)),
  createdBy: userDto(c.creator),
  lastMessageSenderId: userDto(c.lastMessageSender),
  contextType: c.jobPostingId
    ? "JOB_POSTING"
    : c.organizationId
      ? "ORGANIZATION"
      : undefined,
  contextId: c.jobPostingId ?? c.organizationId,
  participants: undefined,
  creator: undefined,
  lastMessageSender: undefined,
});
export async function assertParticipant(
  userId: string,
  conversationId: string,
) {
  const p = await db.conversationParticipant.findFirst({
    where: { userId, conversationId, leftAt: null },
  });
  if (!p)
    throw new ForbiddenError(
      "Bạn không có quyền truy cập cuộc trò chuyện này.",
    );
  return p;
}
async function messageDto(m: any) {
  let metadata = m.metadata ?? undefined;
  if (m.application) {
    const a = m.application;
    const posting = await db.jobPosting.findUniqueOrThrow({
      where: { id: a.jobPostingId },
      include: {
        organization: true,
        jobs: {
          include: {
            position: true,
            shiftDates: {
              include: {
                slots: { select: { status: true } },
                job: { include: { position: true } },
              },
            },
          },
        },
      },
    });
    metadata = {
      type: "APPLICATION_FORM",
      applicationId: a.id,
      status: a.status === "WITHDRAWN" ? "CANCELLED" : a.status,
      workerId: a.workerId,
      jobPostingId: a.jobPostingId,
      organizationId: posting.organizationId,
      title: posting.title,
      shiftIds: a.selectedShifts.map((x: any) => x.shiftDateId),
      selectedShifts: a.selectedShifts.map((x: any) =>
        formatShift(x.shiftDate),
      ),
      jobSnapshot: {
        id: posting.id,
        title: posting.title,
        location: { address: posting.address },
        organization: {
          id: posting.organization.id,
          name: posting.organization.name,
          logo: posting.organization.logo,
        },
        jobs: posting.jobs.map((j) => ({
          id: j.id,
          title: j.title,
          positionName: j.position.name,
        })),
        shiftDates: posting.jobs.flatMap((j) => j.shiftDates.map(formatShift)),
      },
    };
  }
  return {
    _id: m.id,
    id: m.id,
    conversationId: m.conversationId,
    senderId: userDto(m.sender),
    content: m.content,
    type: m.type,
    metadata,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  };
}
export class ChatService {
  expirePendingApplications(
    now = new Date(),
    options: {
      workerId?: string;
      conversationId?: string;
      messageIds?: string[];
    } = {},
  ) {
    return applicationService.expirePending(now, options);
  }
  async getMyConversations(user: JwtPayload) {
    await this.expirePendingApplications(new Date(), { workerId: user.userId });
    const rows = await db.conversation.findMany({
      where: { participants: { some: { userId: user.userId, leftAt: null } } },
      include: conversationInclude,
      orderBy: [
        { lastMessageAt: { sort: "desc", nulls: "last" } },
        { updatedAt: "desc" },
      ],
    });
    return rows.map((c) => ({
      conversation: conversationDto(c),
      myParticipant: c.participants
        .filter((p) => p.userId === user.userId)
        .map((p) => ({ ...p, _id: p.id }))[0],
    }));
  }
  async createConversation(user: JwtPayload, input: CreateConversationInput) {
    let postingId: string | null = null;
    let organizationId: string | null = null;
    const ids = new Set([user.userId, ...input.participantUserIds]);
    if (input.contextType === "JOB_POSTING" && input.contextId) {
      const p = await db.jobPosting.findFirstOrThrow({
        where: { id: input.contextId, status: "PUBLISHED", deletedAt: null },
      });
      if (p.posterId === user.userId)
        throw new BadRequestError(
          "Bạn không thể tự ứng tuyển vào tin của mình.",
        );
      postingId = p.id;
      ids.add(p.posterId);
    } else if (input.contextType === "ORGANIZATION" && input.contextId) {
      if (
        !(await db.organizationMember.count({
          where: {
            organizationId: input.contextId,
            userId: user.userId,
            status: "ACTIVE",
          },
        }))
      )
        throw new ForbiddenError("Bạn không thuộc tổ chức này.");
      organizationId = input.contextId;
    } else if (input.contextId)
      throw new BadRequestError("Ngữ cảnh cuộc trò chuyện không được hỗ trợ.");
    if (ids.size < 2)
      throw new BadRequestError(
        "Cuộc trò chuyện cần ít nhất 2 người tham gia.",
      );
    const dedupeKey = createHash("sha256")
      .update(
        JSON.stringify([
          input.type,
          postingId,
          organizationId,
          [...ids].sort(),
        ]),
      )
      .digest("hex");
    const existed = await db.conversation.findUnique({ where: { dedupeKey } });
    const c = await db.conversation.upsert({
      where: { dedupeKey },
      update: {},
      create: {
        dedupeKey,
        type: input.type,
        title: input.title ?? null,
        jobPostingId: postingId,
        organizationId,
        createdBy: user.userId,
        participants: {
          create: [...ids].map((userId) => ({
            userId,
            role:
              userId === user.userId
                ? user.isSystemAdmin
                  ? "ADMIN"
                  : user.profileTypes.includes("EMPLOYER" as never)
                    ? "EMPLOYER"
                    : "WORKER"
                : "MEMBER",
          })),
        },
      },
    });
    if (input.shiftIds?.length) {
      if (!postingId)
        throw new BadRequestError(
          "Cần chọn tin tuyển dụng trước khi ứng tuyển.",
        );
      await this.createMessage(user, c.id, {
        content: input.initialMessage ?? "Tôi muốn ứng tuyển các ca làm việc.",
        type: "APPLICATION_SHARE" as never,
        metadata: { jobPostingId: postingId, shiftIds: input.shiftIds },
      });
    } else if (input.initialMessage)
      await this.createMessage(user, c.id, {
        content: input.initialMessage,
        type: "TEXT" as never,
      });
    return {
      conversation: conversationDto(
        await db.conversation.findUniqueOrThrow({
          where: { id: c.id },
          include: conversationInclude,
        }),
      ),
      created: !existed,
    };
  }
  async getMessages(
    user: JwtPayload,
    conversationId: string,
    page: number,
    limit: number,
  ) {
    await assertParticipant(user.userId, conversationId);
    await this.expirePendingApplications(new Date(), { conversationId });
    const [rows, total, pinned] = await Promise.all([
      db.chatMessage.findMany({
        where: { conversationId },
        include: messageInclude,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.chatMessage.count({ where: { conversationId } }),
      db.chatMessage.findFirst({
        where: {
          conversationId,
          application: { status: { in: ["PENDING", "SHORTLISTED"] } },
        },
        include: messageInclude,
        orderBy: { createdAt: "desc" },
      }),
    ]);
    if (pinned && !rows.some((r) => r.id === pinned.id)) rows.push(pinned);
    return { items: await Promise.all(rows.reverse().map(messageDto)), total };
  }
  async createMessage(
    user: JwtPayload,
    conversationId: string,
    input: SendMessageInput,
  ) {
    await assertParticipant(user.userId, conversationId);
    if (input.type === "SYSTEM")
      throw new ForbiddenError("Chỉ hệ thống được tạo tin nhắn hệ thống.");
    const id = await transaction(async (tx) => {
      const c = await tx.conversation.findUniqueOrThrow({
        where: { id: conversationId },
      });
      let applicationId: string | null = null;
      if (input.type === "APPLICATION_SHARE") {
        if (!c.jobPostingId)
          throw new BadRequestError(
            "Cuộc trò chuyện không gắn với tin tuyển dụng.",
          );
        const ids = input.metadata?.shiftIds;
        if (
          !Array.isArray(ids) ||
          !z.array(z.string().uuid()).min(1).max(100).safeParse(ids).success
        )
          throw new BadRequestError("Danh sách ca không hợp lệ.");
        applicationId = (
          await createApplication(
            tx,
            user.userId,
            c.jobPostingId,
            ids as string[],
          )
        ).id;
      }
      const m = await tx.chatMessage.create({
        data: {
          conversationId,
          senderId: user.userId,
          content: input.content,
          type: input.type,
          applicationId,
        },
      });
      await tx.conversation.update({
        where: { id: conversationId },
        data: {
          lastMessage: input.content,
          lastMessageAt: m.createdAt,
          lastMessageSenderId: user.userId,
        },
      });
      await tx.conversationParticipant.updateMany({
        where: { conversationId, userId: { not: user.userId }, leftAt: null },
        data: { unreadCount: { increment: 1 } },
      });
      return m.id;
    });
    return messageDto(
      await db.chatMessage.findUniqueOrThrow({
        where: { id },
        include: messageInclude,
      }),
    );
  }
  async markAsRead(user: JwtPayload, conversationId: string) {
    const p = await assertParticipant(user.userId, conversationId);
    const updated = await db.conversationParticipant.update({
      where: { id: p.id },
      data: { unreadCount: 0, lastReadAt: new Date() },
    });
    return { ...updated, _id: updated.id };
  }
  async handleMessageAction(
    user: JwtPayload,
    messageId: string,
    action: "SHORTLIST" | "ACCEPT" | "REJECT" | "CANCEL",
  ) {
    const m = await db.chatMessage.findUniqueOrThrow({
      where: { id: messageId },
    });
    await assertParticipant(user.userId, m.conversationId);
    if (!m.applicationId)
      throw new BadRequestError("Tin nhắn không gắn với đơn ứng tuyển.");
    await this.expirePendingApplications(new Date(), {
      conversationId: m.conversationId,
    });
    await applicationService.act(user.userId, m.applicationId, action);
    return messageDto(
      await db.chatMessage.findUniqueOrThrow({
        where: { id: messageId },
        include: messageInclude,
      }),
    );
  }
  async updateApplicationShifts(
    user: JwtPayload,
    messageId: string,
    shiftIds: string[],
  ) {
    const m = await db.chatMessage.findUniqueOrThrow({
      where: { id: messageId },
    });
    await assertParticipant(user.userId, m.conversationId);
    if (!m.applicationId)
      throw new BadRequestError("Tin nhắn không gắn với đơn ứng tuyển.");
    await applicationService.updateShifts(
      m.applicationId,
      shiftIds,
      user.userId,
    );
    return messageDto(
      await db.chatMessage.findUniqueOrThrow({
        where: { id: messageId },
        include: messageInclude,
      }),
    );
  }
}
export const chatService = new ChatService();
