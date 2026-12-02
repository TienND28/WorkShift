import type { User } from "@prisma/client";
import { db } from "../../infrastructure/database/index.js";
import { ProfileType } from "../../shared/enums/profileType.enum.js";
import { isEmployerProfileComplete } from "../profiles/employer/employer.service.js";
export type OnboardingStage =
  "role" | "worker_setup" | "employer_setup" | "complete";
export interface OnboardingStatus {
  needsOnboarding: boolean;
  stage: OnboardingStage;
  profileType?: ProfileType;
}
export async function resolveOnboardingStatus(
  user: User,
  types: ProfileType[],
): Promise<OnboardingStatus> {
  if (user.isSystemAdmin) return { needsOnboarding: false, stage: "complete" };
  if (!types.length) return { needsOnboarding: true, stage: "role" };
  const type = types.includes(ProfileType.EMPLOYER)
    ? ProfileType.EMPLOYER
    : ProfileType.WORKER;
  // Người lao động được khám phá ngay; chỉ kiểm tra thông tin cơ bản lúc ứng tuyển.
  if (type === ProfileType.WORKER)
    return { needsOnboarding: false, stage: "complete", profileType: type };
  const profile = await db.userProfile.findUnique({
    where: { userId_type: { userId: user.id, type } },
    include: {
      employerProfile: true,
    },
  });
  const complete = Boolean(
    profile?.employerProfile &&
    isEmployerProfileComplete(profile.employerProfile),
  );
  return {
    needsOnboarding: !complete,
    stage: complete ? "complete" : "employer_setup",
    profileType: type,
  };
}
