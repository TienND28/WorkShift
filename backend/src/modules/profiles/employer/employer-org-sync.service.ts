import type { EmployerProfile } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { transaction } from "../../../infrastructure/database/index.js";
import { slugify } from "../../../shared/utils/slug.js";
export async function syncDefaultOrganization(
  userId: string,
  p: EmployerProfile,
) {
  if (
    !p.businessName ||
    !p.organizationType ||
    !p.address ||
    !p.provinceId ||
    !p.districtId ||
    !p.wardId ||
    !p.contactPhone ||
    !p.contactEmail
  )
    return null;
  const payload = {
    name: p.businessName,
    organizationType: p.organizationType,
    address: p.address,
    provinceId: p.provinceId,
    districtId: p.districtId,
    wardId: p.wardId,
    latitude: p.latitude,
    longitude: p.longitude,
    contactPhone: p.contactPhone,
    email: p.contactEmail,
    taxCode: p.taxCode,
    logo: p.logo,
  };
  return transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM employer_profile WHERE id=${p.id}::uuid FOR UPDATE`;
    const current = await tx.employerProfile.findUniqueOrThrow({
      where: { id: p.id },
    });
    if (current.defaultOrganizationId) {
      const owned = await tx.organization.findFirst({
        where: { id: current.defaultOrganizationId, ownerId: userId },
      });
      if (!owned) return null;
      return tx.organization.update({ where: { id: owned.id }, data: payload });
    }
    const owner = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const org = await tx.organization.create({
      data: {
        ...payload,
        ownerId: userId,
        slug: `${slugify(p.businessName!)}-${randomUUID().slice(0, 8)}`,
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
    });
    await tx.employerProfile.update({
      where: { id: p.id },
      data: { defaultOrganizationId: org.id },
    });
    return org;
  });
}
