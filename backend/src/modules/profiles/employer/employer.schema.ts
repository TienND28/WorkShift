import { z } from "zod";
import { RecruiterTitle } from "../../../shared/enums/recruiterTitle.enum.js";
import { idSchema } from "../../../shared/schemas/id.schema.js";

const coordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const updateEmployerProfileSchema = z.object({
  body: z.object({
    businessName: z.string().trim().min(1).max(200),
    organizationType: idSchema,
    taxCode: z.string().trim().max(20).optional(),
    recruiterName: z.string().trim().min(1).max(120),
    recruiterTitle: z.nativeEnum(RecruiterTitle).optional(),
    recruiterTitleOther: z.string().trim().max(80).optional(),
    address: z.string().trim().min(1).max(500),
    provinceId: idSchema,
    districtId: idSchema,
    wardId: idSchema,
    coordinates: coordinatesSchema.optional(),
    contactPhone: z.string().trim().min(8).max(20),
    contactEmail: z.string().trim().email().max(254),
  }),
});

export const sendEmployerEmailOtpSchema = z.object({
  body: z.object({
    email: z.string().trim().email().max(254),
  }),
});

export const verifyEmployerEmailOtpSchema = z.object({
  body: z.object({
    email: z.string().trim().email().max(254),
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Mã OTP phải gồm 6 chữ số"),
  }),
});

export const createEmployerProfileSchema = z.object({
  body: z.object({}).optional().default({}),
});

export type UpdateEmployerProfileInput = z.infer<
  typeof updateEmployerProfileSchema
>["body"];

export type SendEmployerEmailOtpInput = z.infer<
  typeof sendEmployerEmailOtpSchema
>["body"];

export type VerifyEmployerEmailOtpInput = z.infer<
  typeof verifyEmployerEmailOtpSchema
>["body"];
