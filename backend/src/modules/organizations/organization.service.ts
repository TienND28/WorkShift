import type { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { db, transaction } from "../../infrastructure/database/index.js";
import { coordinates, defined } from "../../shared/utils/data.js";
import { ForbiddenError, BadRequestError } from "../../shared/utils/errors.js";
import { slugify } from "../../shared/utils/slug.js";
import type {
  CreateOrganizationInput,
  UpdateOrganizationInput,
  InviteMemberInput,
  UpdateMemberRoleInput,
} from "./organization.schema.js";
const include = { industry: true, socialLinks: true } as const;
export const formatOrganization = (org: any) => ({
  ...org,
  organizationType: org.industry,
  coordinates: coordinates(org),
  latitude: undefined,
  longitude: undefined,
  industry: undefined,
});
export async function validateLocation(
  provinceId: string,
  districtId: string,
  wardId: string,
) {
  if (
    !(await db.ward.findFirst({
      where: { id: wardId, districtId, district: { provinceId } },
    }))
  )
    throw new BadRequestError(
      "Phường, xã không thuộc quận, huyện và tỉnh, thành phố đã chọn.",
    );
}
export async function assertMember(
  userId: string,
  organizationId: string,
  roles?: string[],
) {
  const member = await db.organizationMember.findFirst({
    where: {
      userId,
      organizationId,
      status: "ACTIVE",
      organization: { isActive: true, isDeleted: false },
    },
  });
  if (!member || (roles && !roles.includes(member.role)))
    throw new ForbiddenError(
      "Bạn không có quyền thực hiện thao tác trong tổ chức này.",
    );
  return member;
}
export class OrganizationService {
  getMemberRoles() {
    return [
      { value: "OWNER", label: "Chủ tổ chức", assignable: false },
      { value: "ADMIN", label: "Quản trị viên", assignable: true },
      { value: "RECRUITER", label: "Nhà tuyển dụng", assignable: true },
      { value: "STAFF", label: "Nhân viên", assignable: true },
    ];
  }
  async create(userId: string, data: CreateOrganizationInput) {
    if (
      !(await db.userProfile.findUnique({
        where: { userId_type: { userId, type: "EMPLOYER" } },
      }))
    )
      throw new ForbiddenError("Bạn cần tạo hồ sơ nhà tuyển dụng.");
    await validateLocation(data.provinceId, data.districtId, data.wardId);
    const {
      coordinates: point,
      socialLinks,
      verificationLevel,
      ...fields
    } = data;
    const owner = await db.user.findUniqueOrThrow({ where: { id: userId } });
    return transaction(async (tx) =>
      formatOrganization(
        await tx.organization.create({
          data: {
            ...defined(fields),
            ownerId: userId,
            email: data.email.toLowerCase(),
            slug:
              data.slug ?? `${slugify(data.name)}-${randomUUID().slice(0, 8)}`,
            latitude: point?.lat ?? null,
            longitude: point?.lng ?? null,
            socialLinks: { create: socialLinks ?? [] },
            members: {
              create: {
                userId,
                inviteEmail: owner.email,
                role: "OWNER",
                invitedBy: userId,
                joinedAt: new Date(),
              },
            },
          },
          include,
        }),
      ),
    );
  }
  async listMine(userId: string) {
    const memberships = await db.organizationMember.findMany({
      where: { userId, status: "ACTIVE", organization: { isDeleted: false } },
      include: { organization: { include } },
    });
    return memberships.map((m) => ({
      ...formatOrganization(m.organization),
      myRole: m.role,
    }));
  }
  async getById(userId: string, organizationId: string) {
    await assertMember(userId, organizationId);
    return formatOrganization(
      await db.organization.findUniqueOrThrow({
        where: { id: organizationId },
        include,
      }),
    );
  }
  async update(
    userId: string,
    organizationId: string,
    data: UpdateOrganizationInput,
  ) {
    await assertMember(userId, organizationId, ["OWNER", "ADMIN"]);
    const old = await db.organization.findUniqueOrThrow({
      where: { id: organizationId },
    });
    await validateLocation(
      data.provinceId ?? old.provinceId,
      data.districtId ?? old.districtId,
      data.wardId ?? old.wardId,
    );
    const {
      coordinates: point,
      socialLinks,
      verificationLevel,
      ...fields
    } = data;
    const updated = await db.organization.update({
      where: { id: organizationId },
      data: {
        ...defined(fields),
        ...(data.email ? { email: data.email.toLowerCase() } : {}),
        ...(point ? { latitude: point.lat, longitude: point.lng } : {}),
        ...(socialLinks
          ? { socialLinks: { deleteMany: {}, create: socialLinks } }
          : {}),
      },
      include,
    });
    return {
      organization: formatOrganization(updated),
      message: "Đã cập nhật tổ chức.",
    };
  }
  async uploadLogo(userId: string, organizationId: string, filename: string) {
    await assertMember(userId, organizationId, ["OWNER", "ADMIN"]);
    const logo = `/uploads/organizations/${filename}`;
    await db.organization.update({
      where: { id: organizationId },
      data: { logo },
    });
    return { logo, message: "Đã cập nhật logo." };
  }
  async listMembers(userId: string, organizationId: string) {
    await assertMember(userId, organizationId);
    return db.organizationMember.findMany({
      where: { organizationId, status: { not: "REMOVED" } },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    });
  }
  async inviteMember(
    userId: string,
    organizationId: string,
    data: InviteMemberInput,
  ) {
    await assertMember(userId, organizationId, ["OWNER", "ADMIN"]);
    const email = data.email.toLowerCase();
    const target = await db.user.findUnique({ where: { email } });
    return db.organizationMember.create({
      data: {
        organizationId,
        inviteEmail: email,
        role: data.role,
        invitedBy: userId,
        userId: target?.id ?? null,
        status: target ? "ACTIVE" : "PENDING",
        joinedAt: target ? new Date() : null,
      },
    });
  }
  async updateMemberRole(
    userId: string,
    organizationId: string,
    memberId: string,
    data: UpdateMemberRoleInput,
  ) {
    await assertMember(userId, organizationId, ["OWNER", "ADMIN"]);
    const member = await db.organizationMember.findFirstOrThrow({
      where: { id: memberId, organizationId, status: { not: "REMOVED" } },
    });
    if (member.role === "OWNER")
      throw new ForbiddenError("Không thể thay đổi vai trò chủ tổ chức.");
    return {
      member: await db.organizationMember.update({
        where: { id: memberId },
        data: { role: data.role },
      }),
      message: "Đã cập nhật vai trò.",
    };
  }
}
export const organizationService = new OrganizationService();
