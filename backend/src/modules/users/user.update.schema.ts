import { z } from "zod";
import { Gender } from "../../shared/enums/gender.enum.js";

export const updateUserSchema = z.object({
  body: z
    .object({
      fullName: z.string().trim().min(2).max(120).optional(),
      phone: z
        .string()
        .trim()
        .regex(/^(0|\+84)[0-9]{9,10}$/, "Số điện thoại Việt Nam không hợp lệ")
        .optional(),
      gender: z
        .enum([Gender.MALE, Gender.FEMALE, Gender.OTHER, Gender.ANY])
        .optional(),
      dateOfBirth: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày phải có định dạng năm-tháng-ngày")
        .refine((value) => {
          const date = new Date(`${value}T00:00:00.000Z`);
          return (
            Number.isFinite(date.getTime()) &&
            date.toISOString().slice(0, 10) === value &&
            value <
              new Date().toLocaleDateString("sv-SE", {
                timeZone: "Asia/Ho_Chi_Minh",
              })
          );
        }, "Ngày sinh không hợp lệ hoặc chưa ở trong quá khứ")
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "Vui lòng cung cấp ít nhất một trường",
    }),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>["body"];
