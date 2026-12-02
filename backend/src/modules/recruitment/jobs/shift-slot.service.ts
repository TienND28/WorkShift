import {
  db,
  transaction,
  type Transaction,
} from "../../../infrastructure/database/index.js";
import {
  BadRequestError,
  ConflictError,
} from "../../../shared/utils/errors.js";
export async function lockShift(tx: Transaction, id: string) {
  await tx.$queryRaw`SELECT id FROM job_shift_date WHERE id=${id}::uuid FOR UPDATE`;
  return tx.jobShiftDate.findUniqueOrThrow({ where: { id } });
}
export async function ensureSlots(tx: Transaction, id: string) {
  const shift = await lockShift(tx, id);
  const slots = await tx.jobShiftSlot.findMany({
    where: { shiftDateId: id },
    select: { slotNumber: true },
  });
  const present = new Set(slots.map((s) => s.slotNumber));
  await tx.jobShiftSlot.createMany({
    data: Array.from({ length: shift.totalSlots }, (_, i) => i + 1)
      .filter((n) => !present.has(n))
      .map((slotNumber) => ({ shiftDateId: id, slotNumber })),
  });
  return shift;
}
export async function generateSlotsForShiftDate(id: string) {
  return transaction(async (tx) => {
    await ensureSlots(tx, id);
    return {
      generated: await tx.jobShiftSlot.count({ where: { shiftDateId: id } }),
    };
  });
}
export async function assignInTransaction(
  tx: Transaction,
  params: {
    slotId: string;
    workerId: string;
    assignedBy: string;
    expectedVersion?: number;
    applicationId?: string;
  },
) {
  const slot = await tx.jobShiftSlot.findUniqueOrThrow({
    where: { id: params.slotId },
  });
  const shift = await lockShift(tx, slot.shiftDateId);
  if (!shift.isOpen || shift.startsAt <= new Date())
    throw new BadRequestError("Ca làm việc đã đóng hoặc đã bắt đầu.");
  const result = await tx.jobShiftSlot.updateMany({
    where: {
      id: params.slotId,
      status: "AVAILABLE",
      ...(params.expectedVersion !== undefined
        ? { version: params.expectedVersion }
        : {}),
    },
    data: {
      status: "ASSIGNED",
      workerId: params.workerId,
      assignedBy: params.assignedBy,
      applicationId: params.applicationId ?? null,
      assignedAt: new Date(),
      version: { increment: 1 },
    },
  });
  if (result.count !== 1)
    throw new ConflictError("Suất làm đã được nhận bởi yêu cầu khác.");
  return tx.jobShiftSlot.findUniqueOrThrow({ where: { id: params.slotId } });
}
export const assignWorkerToSlot = (
  params: Parameters<typeof assignInTransaction>[1],
) => transaction((tx) => assignInTransaction(tx, params));
export async function adjustShiftDateSlots(params: {
  shiftDateId: string;
  newTotalSlots: number;
  newAssignedCount: number;
  tx: Transaction;
}) {
  const {
    tx,
    shiftDateId: id,
    newTotalSlots: capacity,
    newAssignedCount: desired,
  } = params;
  const old = await lockShift(tx, id);
  const active = await tx.jobShiftSlot.findMany({
    where: {
      shiftDateId: id,
      status: { in: ["ASSIGNED", "RESERVED", "COMPLETED"] },
    },
    orderBy: { slotNumber: "asc" },
  });
  const named = active.filter((s) => s.workerId || s.status !== "ASSIGNED");
  if (
    desired < named.length ||
    desired > capacity ||
    active.some((s) => s.slotNumber > capacity && s.workerId)
  )
    throw new BadRequestError(
      "Không thể giảm số lượng làm ảnh hưởng đến người đã nhận ca.",
    );
  await tx.jobShiftSlot.deleteMany({
    where: {
      shiftDateId: id,
      slotNumber: { gt: capacity },
      workerId: null,
      status: { in: ["AVAILABLE", "ASSIGNED"] },
    },
  });
  await tx.jobShiftDate.update({
    where: { id },
    data: { totalSlots: capacity },
  });
  await ensureSlots(tx, id);
  const anonymous = await tx.jobShiftSlot.findMany({
    where: { shiftDateId: id, status: "ASSIGNED", workerId: null },
    orderBy: { slotNumber: "desc" },
  });
  const current = await tx.jobShiftSlot.count({
    where: {
      shiftDateId: id,
      status: { in: ["ASSIGNED", "RESERVED", "COMPLETED"] },
    },
  });
  const change = desired - current;
  if (change < 0)
    await tx.jobShiftSlot.updateMany({
      where: { id: { in: anonymous.slice(0, -change).map((s) => s.id) } },
      data: {
        status: "AVAILABLE",
        assignedAt: null,
        version: { increment: 1 },
      },
    });
  if (change > 0) {
    const free = await tx.jobShiftSlot.findMany({
      where: { shiftDateId: id, status: "AVAILABLE" },
      take: change,
      orderBy: { slotNumber: "asc" },
    });
    if (free.length < change) throw new BadRequestError("Không đủ suất trống.");
    await tx.jobShiftSlot.updateMany({
      where: { id: { in: free.map((s) => s.id) } },
      data: {
        status: "ASSIGNED",
        assignedAt: new Date(),
        version: { increment: 1 },
      },
    });
  }
}
