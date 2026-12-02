import { db } from "../../infrastructure/database/index.js";

import { NotFoundError } from "../../shared/utils/errors.js";
import type { UpdateUserInput } from "./user.update.schema.js";
import { formatAuthUser, resolveProfileTypes } from "../auth/auth.helpers.js";
import { resolveOnboardingStatus } from "../auth/onboarding.service.js";

export class UserService {
  async updateMe(userId: string, data: UpdateUserInput) {
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundError("Không tìm thấy tài khoản");
    }

    if (data.fullName !== undefined) user.fullName = data.fullName;
    if (data.phone !== undefined) user.phone = data.phone;
    if (data.gender !== undefined) user.gender = data.gender;
    if (data.dateOfBirth !== undefined) {
      user.dateOfBirth = new Date(`${data.dateOfBirth}T00:00:00.000Z`);
    }

    await db.user.update({
      where: { id: user.id },
      data: {
        username: user.username,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
        gender: user.gender,
        dateOfBirth: user.dateOfBirth,
        lastLoginAt: user.lastLoginAt,
      },
    });

    const profileTypes = await resolveProfileTypes(userId);
    const onboarding = await resolveOnboardingStatus(user, profileTypes);
    return formatAuthUser(user, profileTypes, onboarding);
  }

  async updateAvatar(userId: string, avatarPath: string) {
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundError("Không tìm thấy tài khoản");
    }

    user.avatarUrl = avatarPath;
    await db.user.update({
      where: { id: user.id },
      data: {
        username: user.username,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
        gender: user.gender,
        dateOfBirth: user.dateOfBirth,
        lastLoginAt: user.lastLoginAt,
      },
    });

    const profileTypes = await resolveProfileTypes(userId);
    const onboarding = await resolveOnboardingStatus(user, profileTypes);
    return formatAuthUser(user, profileTypes, onboarding);
  }
}

export const userService = new UserService();
