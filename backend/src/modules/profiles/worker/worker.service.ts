import { db, transaction } from "../../../infrastructure/database/index.js";
import { profileService } from "../profile.service.js";
import { ProfileType } from "../../../shared/enums/profileType.enum.js";
import {
  getWorkerProfileLimits,
  resolveWorkerMembershipTier,
} from "../../../config/workerProfileLimits.js";
import { defined } from "../../../shared/utils/data.js";
import type {
  CreateWorkerProfileInput,
  UpdateWorkerProfileInput,
} from "./worker.schema.js";
const include = {
  preferredIndustries: { include: { industry: true } },
  preferredPositions: {
    include: { position: { include: { industry: true } } },
  },
  preferredDistricts: { include: { district: true } },
  availabilities: true,
} as const;
const format = (p: any) => ({
  ...p,
  expectedSalary: p.expectedSalary == null ? null : Number(p.expectedSalary),
  ratingAvg: Number(p.ratingAvg),
  preferredIndustries: p.preferredIndustries.map((x: any) => x.industry),
  preferredPositions: p.preferredPositions.map((x: any) => x.position),
  preferredLocations: p.preferredDistricts.map((x: any) => x.district),
});
export const workerService = {
  getProfileLimits(userId: string) {
    const tier = resolveWorkerMembershipTier(userId);
    return { tier, limits: getWorkerProfileLimits(tier) };
  },
  async getProfile(userId: string) {
    return format(
      await db.workerProfile.findFirstOrThrow({
        where: { profile: { userId } },
        include,
      }),
    );
  },
  async createProfile(userId: string, data: CreateWorkerProfileInput = {}) {
    await profileService.createProfile(userId, ProfileType.WORKER);
    await this.updateProfile(userId, data);
    return this.getProfile(userId);
  },
  async updateProfile(userId: string, data: UpdateWorkerProfileInput) {
    const worker = await db.workerProfile.findFirstOrThrow({
      where: { profile: { userId } },
    });
    const {
      preferredIndustryIds,
      preferredPositionIds,
      preferredDistrictIds,
      availabilities,
      ...fields
    } = data;
    const derived =
      preferredIndustryIds ??
      (preferredPositionIds
        ? (
            await db.position.findMany({
              where: { id: { in: preferredPositionIds } },
              select: { industryId: true },
            })
          ).map((x) => x.industryId)
        : undefined);
    await transaction(async (tx) => {
      await tx.workerProfile.update({
        where: { id: worker.id },
        data: defined(fields),
      });
      if (derived) {
        await tx.workerIndustry.deleteMany({
          where: { workerProfileId: worker.id },
        });
        await tx.workerIndustry.createMany({
          data: [...new Set(derived)].map((industryId) => ({
            workerProfileId: worker.id,
            industryId,
          })),
        });
      }
      if (preferredPositionIds) {
        await tx.workerPosition.deleteMany({
          where: { workerProfileId: worker.id },
        });
        await tx.workerPosition.createMany({
          data: [...new Set(preferredPositionIds)].map((positionId) => ({
            workerProfileId: worker.id,
            positionId,
          })),
        });
      }
      if (preferredDistrictIds) {
        await tx.workerDistrict.deleteMany({
          where: { workerProfileId: worker.id },
        });
        await tx.workerDistrict.createMany({
          data: [...new Set(preferredDistrictIds)].map((districtId) => ({
            workerProfileId: worker.id,
            districtId,
          })),
        });
      }
      if (availabilities) {
        await tx.workerAvailability.deleteMany({
          where: { workerProfileId: worker.id },
        });
        await tx.workerAvailability.createMany({
          data: availabilities.map((a) => ({
            ...a,
            workerProfileId: worker.id,
          })),
        });
      }
    });
    return {
      profile: await this.getProfile(userId),
      message: "Đã cập nhật hồ sơ.",
    };
  },
};
