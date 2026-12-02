import { z } from "zod";
import { ProfileType } from "../../shared/enums/profileType.enum.js";

const email = z.string().trim().max(254).email().toLowerCase();
export const accountPassword = z
  .string()
  .min(12, "Mật khẩu cần ít nhất 12 ký tự.")
  .refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Mật khẩu vượt quá 72 byte.",
  );
const publicRole = z.enum([ProfileType.WORKER, ProfileType.EMPLOYER], {
  message: "Vui lòng chọn Người lao động hoặc Nhà tuyển dụng.",
});

export const registerSchema = z.object({
  body: z.strictObject({
    email,
    password: accountPassword,
    fullName: z.string().trim().min(2, "Vui lòng nhập họ và tên.").max(120),
    profileType: publicRole,
  }),
});

export const passwordLoginSchema = z.object({
  body: z.strictObject({
    email,
    password: z
      .string()
      .min(1, "Vui lòng nhập mật khẩu.")
      .refine(
        (value) => Buffer.byteLength(value, "utf8") <= 72,
        "Mật khẩu vượt quá 72 byte.",
      ),
    profileType: z.union([publicRole, z.literal("ADMIN")]),
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>["body"];
export type PasswordLoginInput = z.infer<typeof passwordLoginSchema>["body"];

export const googleAuthSchema = z.object({
  body: z.object({
    idToken: z
      .string({ message: "Vui lòng cung cấp mã đăng nhập Google" })
      .min(20, "Mã đăng nhập Google không hợp lệ"),
    profileType: z.enum([ProfileType.WORKER, ProfileType.EMPLOYER]).optional(),
  }),
});

export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string({
      message: "Vui lòng cung cấp mã làm mới phiên đăng nhập",
    }),
  }),
});

export const logoutSchema = z.object({
  body: z
    .object({
      refreshToken: z.string().optional(),
    })
    .optional(),
});

export const selectProfileTypeSchema = z.object({
  body: z.object({
    profileType: z.enum([ProfileType.WORKER, ProfileType.EMPLOYER]),
  }),
});

export type GoogleAuthInput = z.infer<typeof googleAuthSchema>["body"];
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>["body"];
export type SelectProfileTypeInput = z.infer<
  typeof selectProfileTypeSchema
>["body"];
