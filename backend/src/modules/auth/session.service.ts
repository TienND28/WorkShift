import type { Request } from "express";
import jwt from "jsonwebtoken";
import { db, transaction } from "../../infrastructure/database/index.js";
import { ENV } from "../../config/env.js";
import { hashToken } from "../../shared/utils/tokenHash.js";
import { UnauthorizedError } from "../../shared/utils/errors.js";
const sessionData = (userId: string, token: string, req?: Request) => ({
  userId,
  refreshTokenHash: hashToken(token),
  expiredAt: new Date((jwt.decode(token) as { exp: number }).exp * 1000),
  ipAddress: req?.ip ?? null,
  userAgent: req?.headers["user-agent"] ?? null,
});
export const sessionService = {
  async createSession(userId: string, token: string, req?: Request) {
    await db.userSession.create({ data: sessionData(userId, token, req) });
  },
  async validateRefreshSession(token: string) {
    return Boolean(
      await db.userSession.findFirst({
        where: {
          refreshTokenHash: hashToken(token),
          expiredAt: { gt: new Date() },
        },
      }),
    );
  },
  async rotateRefreshSession(
    oldToken: string,
    newToken: string,
    req?: Request,
  ) {
    await transaction(async (tx) => {
      const old = await tx.userSession.findUnique({
        where: { refreshTokenHash: hashToken(oldToken) },
      });
      if (!old || old.expiredAt <= new Date())
        throw new UnauthorizedError("Phiên đăng nhập đã hết hạn.");
      await tx.userSession.delete({ where: { id: old.id } });
      await tx.userSession.create({
        data: sessionData(old.userId, newToken, req),
      });
    });
  },
  async revokeRefreshSession(token: string) {
    await db.userSession.deleteMany({
      where: { refreshTokenHash: hashToken(token) },
    });
  },
};
