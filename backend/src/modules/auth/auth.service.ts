import { assertLoginProfileType } from "./auth.policy.js";
import {
  db,
  transaction,
  type Transaction,
} from "../../infrastructure/database/index.js";
import type { Request } from "express";
import { Prisma } from "@prisma/client";
import { comparePassword, hashPassword } from "../../shared/utils/password.js";
import { usernameFromEmail } from "../../shared/utils/username.js";

import { AuthProvider } from "../../shared/enums/authProvider.enum.js";
import { UserStatus } from "../../shared/enums/userStatus.enum.js";
import { ApiMessages } from "../../shared/constants/index.js";
import {
  generateTokens,
  verifyRefreshToken,
  buildJwtPayload,
  UnauthorizedError,
  NotFoundError,
} from "../../shared/utils/index.js";
import type {
  GoogleAuthInput,
  PasswordLoginInput,
  RefreshTokenInput,
  RegisterInput,
} from "./auth.schema.js";
import { profileService, ensureProfile } from "../profiles/profile.service.js";
import { googleAuthService } from "./google.service.js";
import { sessionService } from "./session.service.js";
import {
  assertUserCanLogin,
  formatAuthUser,
  issueAuthTokens,
  resolveProfileTypes,
} from "./auth.helpers.js";
import { resolveOnboardingStatus } from "./onboarding.service.js";
import type { SelectProfileTypeInput } from "./auth.schema.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
} from "../../shared/utils/errors.js";

async function ensureUniqueUsername(
  tx: Transaction,
  base: string,
): Promise<string> {
  let candidate = base.slice(0, 30);
  let suffix = 0;

  while (await tx.user.findUnique({ where: { username: candidate } })) {
    suffix += 1;
    const tail = String(suffix);
    candidate = `${base.slice(0, 30 - tail.length)}${tail}`;
  }

  return candidate;
}

export class AuthService {
  async register(data: RegisterInput, req?: Request) {
    const passwordHash = await hashPassword(data.password);
    const user = await transaction(async (tx) => {
      const account = await tx.user.create({
        data: {
          email: data.email,
          fullName: data.fullName,
          passwordHash,
          username: await ensureUniqueUsername(
            tx,
            usernameFromEmail(data.email),
          ),
        },
      });
      await ensureProfile(tx, account.id, data.profileType);
      return account;
    }).catch((error: unknown) => {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      )
        throw new ConflictError(
          "Không thể tạo tài khoản. Hãy kiểm tra email hoặc thử lại.",
        );
      throw error;
    });
    const types = [data.profileType];
    return issueAuthTokens(
      user,
      types,
      req,
      await resolveOnboardingStatus(user, types),
    );
  }

  async loginWithPassword(data: PasswordLoginInput, req?: Request) {
    const user = await db.user.findUnique({ where: { email: data.email } });
    // Always perform the same password check for missing and passwordless accounts.
    const dummyHash =
      "$2b$10$C6UzMDM.H6dfI/f/IKcEe.5UtqWj7TYrr52LsLZFMHFJ4kCAsO8Eq";
    const valid = await comparePassword(
      data.password,
      user?.passwordHash ?? dummyHash,
    );
    if (!user?.passwordHash || !valid)
      throw new UnauthorizedError("Email hoặc mật khẩu không chính xác.");
    assertUserCanLogin(user);
    if (user.isSystemAdmin !== (data.profileType === "ADMIN"))
      throw new ForbiddenError(
        "Tài khoản không có quyền đăng nhập tại cổng này.",
      );
    const types = await resolveProfileTypes(user.id);
    if (data.profileType !== "ADMIN") {
      if (!types.length)
        throw new ForbiddenError("Tài khoản chưa có vai trò tại cổng này.");
      assertLoginProfileType(types, data.profileType);
    }
    return issueAuthTokens(
      user,
      types,
      req,
      await resolveOnboardingStatus(user, types),
    );
  }

  async loginWithGoogle(data: GoogleAuthInput, req?: Request) {
    const googleUser = await googleAuthService.verifyIdToken(data.idToken);

    const user = await transaction(async (tx) => {
      const provider = await tx.userAuthProvider.findUnique({
        where: {
          provider_providerUserId: {
            provider: AuthProvider.GOOGLE,
            providerUserId: googleUser.sub,
          },
        },
      });
      let account = provider
        ? await tx.user.findUnique({ where: { id: provider.userId } })
        : await tx.user.findUnique({ where: { email: googleUser.email } });
      if (account) {
        if (account.isSystemAdmin || (!provider && account.passwordHash))
          throw new ForbiddenError(
            "Vui lòng đăng nhập bằng email và mật khẩu.",
          );
        await tx.$queryRaw`SELECT id FROM "user" WHERE id=${account.id}::uuid FOR UPDATE`;
        assertUserCanLogin(account);
        const profiles = await tx.userProfile.findMany({
          where: { userId: account.id },
          select: { type: true },
        });
        assertLoginProfileType(
          profiles.map((p) => p.type),
          data.profileType,
        );
        account = await tx.user.update({
          where: { id: account.id },
          data: {
            fullName: googleUser.fullName.slice(0, 120),
            ...(googleUser.avatarUrl
              ? { avatarUrl: googleUser.avatarUrl }
              : {}),
          },
        });
      } else {
        account = await tx.user.create({
          data: {
            email: googleUser.email,
            username: await ensureUniqueUsername(tx, googleUser.username),
            fullName: googleUser.fullName.slice(0, 120),
            avatarUrl: googleUser.avatarUrl ?? null,
            status: UserStatus.ACTIVE,
          },
        });
      }
      if (!provider)
        await tx.userAuthProvider.create({
          data: {
            userId: account.id,
            provider: AuthProvider.GOOGLE,
            providerUserId: googleUser.sub,
            providerEmail: googleUser.email,
          },
        });
      if (data.profileType)
        await ensureProfile(tx, account.id, data.profileType);
      return account;
    });

    const profileTypes = await resolveProfileTypes(user.id);
    const onboarding = await resolveOnboardingStatus(user, profileTypes);
    return issueAuthTokens(user, profileTypes, req, onboarding);
  }

  async selectProfileType(
    userId: string,
    data: SelectProfileTypeInput,
    req?: Request,
  ) {
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundError("Không tìm thấy tài khoản");
    }

    const existing = await resolveProfileTypes(userId);
    if (user.isSystemAdmin || existing.length > 0) {
      throw new BadRequestError("Tài khoản đã chọn vai trò");
    }

    await profileService.createProfile(userId, data.profileType);
    const profileTypes = await resolveProfileTypes(userId);
    const onboarding = await resolveOnboardingStatus(user, profileTypes);
    return issueAuthTokens(user, profileTypes, req, onboarding);
  }

  async refreshToken(data: RefreshTokenInput, req?: Request) {
    try {
      const decoded = verifyRefreshToken(data.refreshToken);

      const isSessionValid = await sessionService.validateRefreshSession(
        data.refreshToken,
      );
      if (!isSessionValid) {
        throw new UnauthorizedError(ApiMessages.INVALID_TOKEN);
      }

      const user = await db.user.findUnique({ where: { id: decoded.userId } });
      if (!user) {
        throw new UnauthorizedError("Tài khoản không còn tồn tại");
      }

      assertUserCanLogin(user);

      const profileTypes = await resolveProfileTypes(user.id);
      const jwtPayload = buildJwtPayload({
        userId: user.id,
        email: user.email,
        profileTypes,
        isSystemAdmin: user.isSystemAdmin,
      });

      const { accessToken, refreshToken } = generateTokens(jwtPayload);

      await sessionService.rotateRefreshSession(
        data.refreshToken,
        refreshToken,
        req,
      );

      return { accessToken, refreshToken };
    } catch {
      throw new UnauthorizedError(ApiMessages.INVALID_TOKEN);
    }
  }

  async getProfile(userId: string) {
    const user = await db.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new NotFoundError("Không tìm thấy tài khoản");
    }

    const profileTypes = await resolveProfileTypes(userId);
    const onboarding = await resolveOnboardingStatus(user, profileTypes);
    return formatAuthUser(user, profileTypes, onboarding);
  }

  async logout(refreshToken?: string) {
    if (refreshToken) {
      await sessionService.revokeRefreshSession(refreshToken);
    }

    return { message: ApiMessages.LOGOUT_SUCCESS };
  }
}

export const authService = new AuthService();
