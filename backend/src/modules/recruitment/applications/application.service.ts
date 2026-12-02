import type { ApplicationStatus, Prisma } from "@prisma/client";
import {
  db,
  transaction,
  type Transaction,
} from "../../../infrastructure/database/index.js";
import {
  BadRequestError,
  ForbiddenError,
  ConflictError,
} from "../../../shared/utils/errors.js";
import {
  assignInTransaction,
  ensureSlots,
} from "../jobs/shift-slot.service.js";
import { formatShift } from "../jobs/job-posting.service.js";
import { hasWorkerBasics } from "../../profiles/worker/worker-basics.policy.js";
const pending = ["PENDING", "SHORTLISTED"] as const;
export const applicationInclude = {
  selectedShifts: {
    include: {
      shiftDate: {
        include: {
          slots: { select: { status: true } },
          job: { include: { position: true } },
        },
      },
    },
  },
  jobPosting: { include: { organization: true } },
  events: { orderBy: { occurredAt: "asc" } },
  messages: true,
} satisfies Prisma.ApplicationInclude;
export async function validateSelectedShifts(
  tx: Transaction,
  workerId: string,
  postingId: string,
  ids: string[],
  excludeApplicationId?: string,
) {
  const unique = [...new Set(ids)];
  if (!unique.length || unique.length !== ids.length)
    throw new BadRequestError("Cần chọn các ca làm việc không trùng lặp.");
  await tx.$queryRaw`SELECT id FROM "user" WHERE id=${workerId}::uuid FOR UPDATE`;
  const p = await tx.jobPosting.findFirstOrThrow({
    where: {
      id: postingId,
      status: "PUBLISHED",
      deletedAt: null,
      organization: { isActive: true, isDeleted: false },
    },
  });
  if (
    p.posterId === workerId ||
    (await tx.organizationMember.count({
      where: {
        userId: workerId,
        organizationId: p.organizationId,
        status: "ACTIVE",
      },
    }))
  )
    throw new ForbiddenError("Bạn không thể ứng tuyển vào tổ chức của mình.");
  for (const id of [...unique].sort()) await ensureSlots(tx, id);
  const shifts = await tx.jobShiftDate.findMany({
    where: {
      id: { in: unique },
      job: { jobPostingId: postingId, isActive: true },
      isOpen: true,
      startsAt: { gt: new Date() },
    },
    include: { slots: { where: { status: "AVAILABLE" } } },
  });
  if (shifts.length !== unique.length || shifts.some((s) => !s.slots.length))
    throw new BadRequestError(
      "Một hoặc nhiều ca đã bắt đầu, đã đóng hoặc đã đủ người.",
    );
  const relationship = await tx.workerRelationship.findUnique({
    where: {
      organizationId_workerId: { organizationId: p.organizationId, workerId },
    },
  });
  if (relationship?.status === "BLOCKED")
    throw new ForbiddenError("Bạn không thể ứng tuyển vào tổ chức này.");
  const experienced = await tx.jobShiftSlot.count({
    where: {
      workerId,
      status: { in: ["ASSIGNED", "COMPLETED"] },
      shiftDate: { job: { jobPosting: { organizationId: p.organizationId } } },
    },
  });
  if (!experienced && unique.length > 2)
    throw new BadRequestError(
      "Lần đầu ứng tuyển vào doanh nghiệp, bạn được chọn tối đa 2 ca trải nghiệm.",
    );
  const prior = await tx.applicationShift.findMany({
    where: {
      application: {
        workerId,
        status: { in: [...pending, "ACCEPTED"] },
        ...(excludeApplicationId ? { id: { not: excludeApplicationId } } : {}),
      },
    },
    include: { shiftDate: true },
  });
  for (let i = 0; i < shifts.length; i++) {
    const a = shifts[i]!;
    if (
      shifts
        .slice(i + 1)
        .some((b) => a.startsAt < b.endsAt && b.startsAt < a.endsAt) ||
      prior.some(
        ({ shiftDate: b }) => a.startsAt < b.endsAt && b.startsAt < a.endsAt,
      )
    )
      throw new BadRequestError(
        "Ca đã chọn trùng thời gian với ca hoặc đơn ứng tuyển hiện có.",
      );
  }
  return shifts;
}
export async function createApplication(
  tx: Transaction,
  workerId: string,
  postingId: string,
  ids: string[],
) {
  const worker = await tx.user.findUniqueOrThrow({ where: { id: workerId } });
  if (!hasWorkerBasics(worker))
    throw new BadRequestError(
      "Vui lòng bổ sung họ tên, ngày sinh, giới tính và số điện thoại trước khi ứng tuyển.",
    );
  await validateSelectedShifts(tx, workerId, postingId, ids);
  return tx.application.create({
    data: {
      workerId,
      jobPostingId: postingId,
      selectedShifts: { create: ids.map((shiftDateId) => ({ shiftDateId })) },
      events: {
        create: { type: "SUBMITTED", toStatus: "PENDING", actorId: workerId },
      },
    },
  });
}
async function systemEvent(
  tx: Transaction,
  applicationId: string,
  content: string,
) {
  const message = await tx.chatMessage.findUnique({ where: { applicationId } });
  if (message) {
    await tx.chatMessage.create({
      data: { conversationId: message.conversationId, type: "SYSTEM", content },
    });
    await tx.conversation.update({
      where: { id: message.conversationId },
      data: {
        lastMessage: content,
        lastMessageAt: new Date(),
        lastMessageSenderId: null,
      },
    });
  }
}
export function applicationDto(a: any) {
  return {
    ...a,
    organizationId: {
      ...a.jobPosting.organization,
      _id: a.jobPosting.organization.id,
    },
    jobPostingId: {
      ...a.jobPosting,
      _id: a.jobPosting.id,
      location: { address: a.jobPosting.address },
    },
    workerId: a.workerId,
    conversationId: a.messages?.conversationId ?? null,
    chatMessageId: a.messages?.id ?? null,
    shiftDateIds: a.selectedShifts.map((x: any) => ({
      ...formatShift(x.shiftDate),
      _id: x.shiftDate.id,
    })),
    selectedShifts: undefined,
    jobPosting: undefined,
    messages: undefined,
  };
}
export const applicationService = {
  async act(
    userId: string,
    id: string,
    action: "SHORTLIST" | "ACCEPT" | "REJECT" | "CANCEL",
  ) {
    return transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM application WHERE id=${id}::uuid FOR UPDATE`;
      const a = await tx.application.findUniqueOrThrow({
        where: { id },
        include: { selectedShifts: true, jobPosting: true },
      });
      if (action === "CANCEL") {
        if (a.workerId !== userId)
          throw new ForbiddenError("Bạn không có quyền hủy đơn này.");
      } else if (
        !(await tx.organizationMember.count({
          where: {
            userId,
            organizationId: a.jobPosting.organizationId,
            status: "ACTIVE",
            role: { in: ["OWNER", "ADMIN", "RECRUITER"] },
          },
        }))
      )
        throw new ForbiddenError("Bạn không có quyền duyệt đơn này.");
      const allowed =
        action === "CANCEL" ? [...pending, "ACCEPTED"] : [...pending];
      if (!allowed.includes(a.status as never))
        throw new ConflictError("Đơn ứng tuyển đã được xử lý.");
      const status: ApplicationStatus =
        action === "SHORTLIST"
          ? "SHORTLISTED"
          : action === "ACCEPT"
            ? "ACCEPTED"
            : action === "REJECT"
              ? "REJECTED"
              : "WITHDRAWN";
      if (status === "ACCEPTED") {
        await tx.$queryRaw`SELECT id FROM "user" WHERE id=${a.workerId}::uuid FOR UPDATE`;
        for (const s of [...a.selectedShifts].sort((x, y) =>
          x.shiftDateId.localeCompare(y.shiftDateId),
        )) {
          await ensureSlots(tx, s.shiftDateId);
          const slot = await tx.jobShiftSlot.findFirst({
            where: { shiftDateId: s.shiftDateId, status: "AVAILABLE" },
            orderBy: { slotNumber: "asc" },
          });
          if (!slot)
            throw new ConflictError(
              "Một ca đã đủ người. Đơn chưa được chấp nhận.",
            );
          await assignInTransaction(tx, {
            slotId: slot.id,
            workerId: a.workerId,
            assignedBy: userId,
            applicationId: id,
          });
        }
      }
      if (status === "WITHDRAWN") {
        const started = await tx.jobShiftSlot.count({
          where: {
            applicationId: id,
            status: { in: ["ASSIGNED", "COMPLETED"] },
            shiftDate: { startsAt: { lte: new Date() } },
          },
        });
        if (started)
          throw new BadRequestError("Không thể hủy đơn có ca đã bắt đầu.");
        await tx.jobShiftSlot.updateMany({
          where: {
            applicationId: id,
            status: { in: ["ASSIGNED", "RESERVED"] },
          },
          data: {
            workerId: null,
            assignedBy: null,
            applicationId: null,
            assignedAt: null,
            status: "AVAILABLE",
            version: { increment: 1 },
          },
        });
      }
      const at = new Date();
      const updated = await tx.application.update({
        where: { id },
        data: {
          status,
          version: { increment: 1 },
          ...(status === "WITHDRAWN"
            ? { withdrawnAt: at }
            : status !== "SHORTLISTED"
              ? { decidedAt: at }
              : {}),
          events: {
            create: {
              type: status,
              applicationVersion: a.version + 1,
              fromStatus: a.status,
              toStatus: status,
              actorId: userId,
            },
          },
        },
      });
      const text = {
        SHORTLISTED: "Nhà tuyển dụng đang cân nhắc đơn ứng tuyển.",
        ACCEPTED: "Nhà tuyển dụng đã chấp nhận đơn ứng tuyển.",
        REJECTED: "Nhà tuyển dụng đã từ chối đơn ứng tuyển.",
        WITHDRAWN: "Người lao động đã hủy đơn ứng tuyển.",
      }[status as "SHORTLISTED" | "ACCEPTED" | "REJECTED" | "WITHDRAWN"];
      await systemEvent(tx, id, text);
      return updated;
    });
  },
  async updateShifts(id: string, ids: string[], workerId: string) {
    return transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM application WHERE id=${id}::uuid FOR UPDATE`;
      const a = await tx.application.findUniqueOrThrow({ where: { id } });
      if (a.workerId !== workerId)
        throw new ForbiddenError("Bạn không có quyền sửa đơn này.");
      if (a.status !== "PENDING")
        throw new BadRequestError("Chỉ có thể sửa đơn đang chờ duyệt.");
      await validateSelectedShifts(tx, workerId, a.jobPostingId, ids, id);
      await tx.applicationShift.deleteMany({ where: { applicationId: id } });
      await tx.applicationShift.createMany({
        data: ids.map((shiftDateId) => ({ applicationId: id, shiftDateId })),
      });
      await tx.application.update({
        where: { id },
        data: {
          version: { increment: 1 },
          events: {
            create: {
              type: "SHIFTS_UPDATED",
              applicationVersion: a.version + 1,
              details: { shiftIds: ids },
              fromStatus: a.status,
              toStatus: a.status,
              actorId: workerId,
            },
          },
        },
      });
      await systemEvent(tx, id, "Người lao động đã cập nhật ca ứng tuyển.");
    });
  },
  async expirePending(
    now = new Date(),
    options: { workerId?: string; conversationId?: string } = {},
  ) {
    const where: Prisma.ApplicationWhereInput = {
      status: { in: [...pending] },
      selectedShifts: { some: { shiftDate: { startsAt: { lte: now } } } },
      ...(options.workerId ? { workerId: options.workerId } : {}),
      ...(options.conversationId
        ? { messages: { conversationId: options.conversationId } }
        : {}),
    };
    const candidates = await db.application.findMany({
      where,
      select: { id: true },
    });
    let expired = 0;
    for (const { id } of candidates)
      await transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM application WHERE id=${id}::uuid FOR UPDATE`;
        const a = await tx.application.findFirst({ where: { id, ...where } });
        if (!a) return;
        await tx.application.update({
          where: { id },
          data: {
            status: "EXPIRED",
            expiredAt: now,
            version: { increment: 1 },
            events: {
              create: {
                type: "EXPIRED",
                applicationVersion: a.version + 1,
                fromStatus: a.status,
                toStatus: "EXPIRED",
                reason: "SHIFT_STARTED",
              },
            },
          },
        });
        await tx.jobShiftSlot.updateMany({
          where: { applicationId: id, status: "RESERVED" },
          data: {
            status: "AVAILABLE",
            workerId: null,
            applicationId: null,
            assignedAt: null,
            assignedBy: null,
            version: { increment: 1 },
          },
        });
        await systemEvent(
          tx,
          id,
          "Đơn ứng tuyển đã hết hạn vì ca làm đã bắt đầu.",
        );
        expired++;
      });
    return expired;
  },
  async listForWorker(
    workerId: string,
    page: number,
    limit: number,
    status?: ApplicationStatus,
  ) {
    await this.expirePending(new Date(), { workerId });
    const where = { workerId, ...(status ? { status } : {}) };
    const [items, total] = await db.$transaction(async (tx) => {
      const items = await tx.application.findMany({
        where,
        include: applicationInclude,
        orderBy: [{ appliedAt: "desc" }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      });
      const total = await tx.application.count({ where });
      return [items, total] as const;
    });
    return { items: items.map(applicationDto), total, page, limit };
  },
};
