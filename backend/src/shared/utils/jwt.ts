import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { ENV } from "../../config/env.js";
import { ProfileType } from "../enums/profileType.enum.js";

export interface JwtPayload {
  userId: string;
  email: string;
  profileTypes: ProfileType[];
  isSystemAdmin: boolean;
  /** @deprecated Use profileTypes — kept for existing authorize() calls */
  role: "admin" | "employer" | "worker";
}

export const buildJwtPayload = (input: {
  userId: string;
  email: string;
  profileTypes: ProfileType[];
  isSystemAdmin: boolean;
}): JwtPayload => {
  let role: JwtPayload["role"] = "worker";
  if (input.isSystemAdmin) {
    role = "admin";
  } else if (input.profileTypes.includes(ProfileType.EMPLOYER)) {
    role = "employer";
  }

  return {
    userId: input.userId,
    email: input.email,
    profileTypes: input.profileTypes,
    isSystemAdmin: input.isSystemAdmin,
    role,
  };
};

export const generateAccessToken = (payload: JwtPayload): string => {
  return jwt.sign({ ...payload, tokenUse: "access" }, ENV.jwtSecret, {
    expiresIn: ENV.jwtExpiresIn,
  } as jwt.SignOptions);
};

export const generateRefreshToken = (payload: JwtPayload): string => {
  return jwt.sign({ ...payload, tokenUse: "refresh" }, ENV.jwtRefreshSecret, {
    jwtid: randomUUID(),
    expiresIn: ENV.jwtRefreshExpiresIn,
  } as jwt.SignOptions);
};

export const verifyToken = (token: string): JwtPayload => {
  const decoded = jwt.verify(token, ENV.jwtSecret) as JwtPayload & {
    tokenUse?: string;
  };
  if (decoded.tokenUse !== "access")
    throw new Error("Loại token không hợp lệ.");
  return decoded;
};

export const verifyRefreshToken = (token: string): JwtPayload => {
  const decoded = jwt.verify(token, ENV.jwtRefreshSecret) as JwtPayload & {
    tokenUse?: string;
  };
  if (decoded.tokenUse !== "refresh")
    throw new Error("Loại token không hợp lệ.");
  return decoded;
};

export const generateTokens = (payload: JwtPayload) => {
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
};

export const decodeToken = (token: string): JwtPayload | null => {
  try {
    return jwt.decode(token) as JwtPayload;
  } catch {
    return null;
  }
};
