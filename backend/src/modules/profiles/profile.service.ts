import {
  db,
  transaction,
  type Transaction,
} from "../../infrastructure/database/index.js";
import { ProfileType } from "../../shared/enums/profileType.enum.js";
import { assertLoginProfileType } from "../auth/auth.policy.js";

export async function ensureProfile(
  tx: Transaction,
  userId: string,
  type: ProfileType,
) {
  await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId}::uuid FOR UPDATE`;
  const existing = await tx.userProfile.findMany({
    where: { userId },
    select: { type: true },
  });
  assertLoginProfileType(
    existing.map((p) => p.type),
    type,
  );
  const profile = await tx.userProfile.upsert({
    where: { userId_type: { userId, type } },
    create: { userId, type },
    update: {},
  });
  if (type === "WORKER")
    await tx.workerProfile.upsert({
      where: { profileId: profile.id },
      create: { profileId: profile.id },
      update: {},
    });
  else
    await tx.employerProfile.upsert({
      where: { profileId: profile.id },
      create: { profileId: profile.id },
      update: {},
    });
  return profile;
}
export const profileService = {
  async getProfileTypesByUserId(userId: string): Promise<ProfileType[]> {
    return (
      await db.userProfile.findMany({
        where: { userId },
        select: { type: true },
      })
    ).map((p) => p.type as ProfileType);
  },
  createProfile(userId: string, type: ProfileType) {
    return transaction((tx) => ensureProfile(tx, userId, type));
  },
};
