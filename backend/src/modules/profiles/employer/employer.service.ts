import { randomInt, timingSafeEqual } from "node:crypto";
import type { EmployerProfile } from "@prisma/client";
import { db, transaction } from "../../../infrastructure/database/index.js";
import { coordinates, defined } from "../../../shared/utils/data.js";
import {
  BadRequestError,
  TooManyRequestsError,
} from "../../../shared/utils/errors.js";
import { hashToken } from "../../../shared/utils/tokenHash.js";
import { sendEmployerEmailOtp } from "../../../infrastructure/email/email.service.js";
import { profileService } from "../profile.service.js";
import { ProfileType } from "../../../shared/enums/profileType.enum.js";
import { validateLocation } from "../../organizations/organization.service.js";
import { syncDefaultOrganization } from "./employer-org-sync.service.js";
import type {
  SendEmployerEmailOtpInput,
  UpdateEmployerProfileInput,
  VerifyEmployerEmailOtpInput,
} from "./employer.schema.js";
export function isEmployerProfileComplete(p: EmployerProfile) {
  return Boolean(
    p.setupCompletedAt &&
    p.businessName &&
    p.organizationType &&
    p.recruiterName &&
    p.address &&
    p.wardId &&
    p.contactPhone &&
    p.contactEmailVerified,
  );
}
const labels: Record<string, string> = {
  OWNER: "Chủ cửa hàng / Chủ doanh nghiệp",
  MANAGER: "Quản lý",
  HR: "Nhân sự",
  OTHER: "Khác",
};
const format = (p: EmployerProfile) => ({
  ...p,
  coordinates: coordinates(p),
  latitude: undefined,
  longitude: undefined,
  recruiterTitleLabel: p.recruiterTitle ? labels[p.recruiterTitle] : null,
  isComplete: isEmployerProfileComplete(p),
});
async function load(userId: string) {
  return db.employerProfile.findFirstOrThrow({
    where: { profile: { userId } },
  });
}
async function complete(userId: string) {
  let p = await load(userId);
  if (
    p.businessName &&
    p.organizationType &&
    p.recruiterName &&
    p.address &&
    p.provinceId &&
    p.districtId &&
    p.wardId &&
    p.contactPhone &&
    p.contactEmailVerified
  ) {
    await syncDefaultOrganization(userId, p);
    p = await db.employerProfile.update({
      where: { id: p.id },
      data: { setupCompletedAt: p.setupCompletedAt ?? new Date() },
    });
  }
  return p;
}
export const employerService = {
  async createProfile(userId: string) {
    await profileService.createProfile(userId, ProfileType.EMPLOYER);
    return this.getProfile(userId);
  },
  async getProfile(userId: string) {
    return format(await load(userId));
  },
  async updateProfile(userId: string, data: UpdateEmployerProfileInput) {
    await validateLocation(data.provinceId, data.districtId, data.wardId);
    const [user, p] = await Promise.all([
      db.user.findUniqueOrThrow({ where: { id: userId } }),
      load(userId),
    ]);
    const { coordinates: point, ...fields } = data;
    const sameAddress =
      p.address === data.address &&
      p.provinceId === data.provinceId &&
      p.districtId === data.districtId &&
      p.wardId === data.wardId;
    const email = data.contactEmail.toLowerCase();
    const verified =
      email === user.email ||
      (p.contactEmail === email && p.contactEmailVerified);
    await db.employerProfile.update({
      where: { id: p.id },
      data: {
        ...defined(fields),
        taxCode: data.taxCode ?? null,
        contactEmail: email,
        latitude: point?.lat ?? (sameAddress ? p.latitude : null),
        longitude: point?.lng ?? (sameAddress ? p.longitude : null),
        contactEmailVerified: verified,
        contactEmailVerifiedAt: verified
          ? (p.contactEmailVerifiedAt ?? new Date())
          : null,
      },
    });
    return format(await complete(userId));
  },
  async sendEmailOtp(userId: string, data: SendEmployerEmailOtpInput) {
    const email = data.email.toLowerCase();
    const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
    if (email === user.email) {
      const p = await load(userId);
      await db.employerProfile.update({
        where: { id: p.id },
        data: {
          contactEmail: email,
          contactEmailVerified: true,
          contactEmailVerifiedAt: new Date(),
        },
      });
      return {
        autoVerified: true,
        profile: format(await complete(userId)),
        message: "Đã xác thực email tài khoản.",
      };
    }
    const otp = String(randomInt(100000, 1000000));
    await transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId}::uuid FOR UPDATE`;
      const recent = await tx.emailVerification.findUnique({
        where: {
          userId_purpose_email: {
            userId,
            purpose: "EMPLOYER_CONTACT_EMAIL",
            email,
          },
        },
      });
      if (recent && Date.now() - recent.createdAt.getTime() < 60000)
        throw new TooManyRequestsError(
          "Vui lòng đợi 60 giây trước khi gửi lại mã.",
        );
      const payload = {
        otpHash: hashToken(otp),
        attempts: 0,
        expiresAt: new Date(Date.now() + 600000),
        createdAt: new Date(),
      };
      await tx.emailVerification.upsert({
        where: {
          userId_purpose_email: {
            userId,
            purpose: "EMPLOYER_CONTACT_EMAIL",
            email,
          },
        },
        create: {
          userId,
          email,
          purpose: "EMPLOYER_CONTACT_EMAIL",
          ...payload,
        },
        update: payload,
      });
    });
    await sendEmployerEmailOtp(email, otp);
    return { autoVerified: false, message: "Đã gửi mã xác thực tới email." };
  },
  async verifyEmailOtp(userId: string, data: VerifyEmployerEmailOtpInput) {
    const email = data.email.toLowerCase();
    const valid = await transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId}::uuid FOR UPDATE`;
      const record = await tx.emailVerification.findUnique({
        where: {
          userId_purpose_email: {
            userId,
            purpose: "EMPLOYER_CONTACT_EMAIL",
            email,
          },
        },
      });
      if (!record || record.expiresAt <= new Date() || record.attempts >= 5)
        throw new BadRequestError(
          "Mã xác thực không hợp lệ, đã hết hạn hoặc đã vượt số lần thử.",
        );
      if (
        !timingSafeEqual(
          Buffer.from(hashToken(data.otp)),
          Buffer.from(record.otpHash),
        )
      ) {
        await tx.emailVerification.update({
          where: { id: record.id },
          data: { attempts: { increment: 1 } },
        });
        return false;
      }
      const p = await tx.employerProfile.findFirstOrThrow({
        where: { profile: { userId } },
      });
      if (p.contactEmail && p.contactEmail !== email)
        throw new BadRequestError(
          "Email hồ sơ đã thay đổi. Vui lòng gửi mã mới.",
        );
      await tx.employerProfile.update({
        where: { id: p.id },
        data: {
          contactEmail: email,
          contactEmailVerified: true,
          contactEmailVerifiedAt: new Date(),
        },
      });
      await tx.emailVerification.delete({ where: { id: record.id } });
      return true;
    });
    if (!valid) throw new BadRequestError("Mã xác thực không đúng.");
    return {
      message: "Xác thực email thành công.",
      profile: format(await complete(userId)),
    };
  },
  async uploadLogo(userId: string, filename: string) {
    const p = await load(userId);
    const logo = `/uploads/employers/${filename}`;
    const updated = await db.employerProfile.update({
      where: { id: p.id },
      data: { logo },
    });
    if (updated.setupCompletedAt)
      await syncDefaultOrganization(userId, updated);
    return {
      logo,
      profile: format(await load(userId)),
      message: "Đã cập nhật logo.",
    };
  },
};
