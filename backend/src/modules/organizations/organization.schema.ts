import { z } from "zod";
import { idSchema } from "../../shared/schemas/id.schema.js";
import { OrganizationMemberRole } from "../../shared/enums/organizationMemberRole.enum.js";
import { OrganizationLevel } from "./organization.types.js";

const socialLinkSchema = z.object({
  platform: z.enum(["FACEBOOK", "ZALO", "LINKEDIN"]),
  url: z.string().url("Liên kết mạng xã hội không hợp lệ"),
});

const coordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

const organizationFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Tên tổ chức phải có ít nhất 2 ký tự")
    .max(200),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Đường dẫn không hợp lệ")
    .optional(),
  description: z.string().trim().max(5000).optional(),
  organizationType: idSchema,
  address: z.string().trim().min(5, "Vui lòng nhập địa chỉ").max(500),
  provinceId: idSchema,
  districtId: idSchema,
  wardId: idSchema,
  coordinates: coordinatesSchema.optional(),
  contactPhone: z
    .string()
    .trim()
    .regex(/^(0|\+84)[0-9]{9,10}$/, "Số điện thoại Việt Nam không hợp lệ"),
  email: z.string().trim().email("Email không hợp lệ"),
  website: z.string().url().optional(),
  socialLinks: z.array(socialLinkSchema).max(5).optional(),
  taxCode: z.string().trim().max(20).optional(),
  verificationLevel: z
    .union([
      z.literal(OrganizationLevel.LEVEL_1),
      z.literal(OrganizationLevel.LEVEL_2),
    ])
    .optional(),
});

export const createOrganizationSchema = z.object({
  body: organizationFieldsSchema,
});

export const updateOrganizationSchema = z.object({
  params: z.object({
    organizationId: idSchema,
  }),
  body: organizationFieldsSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Vui lòng cung cấp ít nhất một trường",
    }),
});

export const organizationIdParamSchema = z.object({
  params: z.object({
    organizationId: idSchema,
  }),
});

export const inviteMemberSchema = z.object({
  params: z.object({
    organizationId: idSchema,
  }),
  body: z.object({
    email: z.string().trim().email("Email không hợp lệ"),
    role: z.enum([
      OrganizationMemberRole.ADMIN,
      OrganizationMemberRole.STAFF,
      OrganizationMemberRole.RECRUITER,
    ]),
  }),
});

export const updateMemberRoleSchema = z.object({
  params: z.object({
    organizationId: idSchema,
    memberId: idSchema,
  }),
  body: z.object({
    role: z.enum([
      OrganizationMemberRole.ADMIN,
      OrganizationMemberRole.STAFF,
      OrganizationMemberRole.RECRUITER,
    ]),
  }),
});

export type CreateOrganizationInput = z.infer<
  typeof createOrganizationSchema
>["body"];
export type UpdateOrganizationInput = z.infer<
  typeof updateOrganizationSchema
>["body"];
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>["body"];
export type UpdateMemberRoleInput = z.infer<
  typeof updateMemberRoleSchema
>["body"];

export const createOrganizationPositionSchema = z.object({
  params: z.object({
    organizationId: idSchema,
  }),
  body: z.object({
    name: z
      .string()
      .trim()
      .min(1, "Tên bộ phận không được trống")
      .max(100, "Tên bộ phận tối đa 100 ký tự"),
    catalogPositionId: idSchema,
  }),
});

export const updateOrganizationPositionSchema = z.object({
  params: z.object({
    organizationId: idSchema,
    positionId: idSchema,
  }),
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(1, "Tên bộ phận không được trống")
        .max(100, "Tên bộ phận tối đa 100 ký tự")
        .optional(),
      catalogPositionId: idSchema.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "Vui lòng cung cấp ít nhất một trường",
    }),
});

export const deleteOrganizationPositionSchema = z.object({
  params: z.object({
    organizationId: idSchema,
    positionId: idSchema,
  }),
});

export type CreateOrganizationPositionInput = z.infer<
  typeof createOrganizationPositionSchema
>["body"];
export type UpdateOrganizationPositionInput = z.infer<
  typeof updateOrganizationPositionSchema
>["body"];
