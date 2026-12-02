import { z } from "zod";

import type { WorkerProfileLimits } from "../../../config/workerProfileLimits.js";

import { getWorkerProfileLimits } from "../../../config/workerProfileLimits.js";

import { WorkerMembershipTier } from "../../../shared/enums/workerMembershipTier.enum.js";

const idSchema = z

  .string()

  .uuid("Mã định danh không hợp lệ");

const timeSchema = z

  .string()

  .regex(/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/, "Giờ phải có định dạng HH:mm");

export const workerAvailabilitySchema = z

  .object({
    weekday: z

      .number()

      .int("Thứ trong tuần phải là số nguyên")

      .min(0, "Thứ trong tuần phải nằm trong khoảng 0 đến 6")

      .max(6, "Thứ trong tuần phải nằm trong khoảng 0 đến 6"),

    startTime: timeSchema,

    endTime: timeSchema,
  })

  .refine((slot) => slot.startTime < slot.endTime, {
    message: "Giờ bắt đầu phải trước giờ kết thúc",

    path: ["endTime"],
  });

export function createWorkerProfileFieldsSchema(limits: WorkerProfileLimits) {
  return z.object({
    bio: z
      .string()
      .trim()
      .max(2000, "Giới thiệu không được vượt quá 2.000 ký tự")
      .optional(),

    expectedSalary: z

      .number()

      .min(0, "Mức lương mong muốn không được âm")

      .optional(),

    preferredIndustryIds: z

      .array(idSchema)

      .max(limits.preferredIndustries)

      .optional(),

    preferredPositionIds: z

      .array(idSchema)

      .max(limits.preferredPositions)

      .optional(),

    preferredDistrictIds: z

      .array(idSchema)

      .max(limits.preferredDistricts)

      .optional(),

    availabilities: z

      .array(workerAvailabilitySchema)

      .max(limits.availabilities)

      .optional(),
  });
}

export function createWorkerProfileSchemaForTier(
  tier: WorkerMembershipTier = WorkerMembershipTier.FREE,
) {
  const limits = getWorkerProfileLimits(tier);

  return z.object({
    body: createWorkerProfileFieldsSchema(limits).optional().default({}),
  });
}

export function updateWorkerProfileSchemaForTier(
  tier: WorkerMembershipTier = WorkerMembershipTier.FREE,
) {
  const limits = getWorkerProfileLimits(tier);

  return z.object({
    body: createWorkerProfileFieldsSchema(limits).refine(
      (data) => Object.keys(data).length > 0,

      { message: "Vui lòng cung cấp ít nhất một trường" },
    ),
  });
}

/** Mặc định FREE — route nên dùng middleware theo tier user. */

export const createWorkerProfileSchema = createWorkerProfileSchemaForTier();

export const updateWorkerProfileSchema = updateWorkerProfileSchemaForTier();

export type WorkerAvailabilityInput = z.infer<typeof workerAvailabilitySchema>;

export type CreateWorkerProfileInput = z.infer<
  ReturnType<typeof createWorkerProfileFieldsSchema>
>;

export type UpdateWorkerProfileInput = CreateWorkerProfileInput;
