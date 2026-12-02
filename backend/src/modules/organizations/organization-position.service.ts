import { db } from "../../infrastructure/database/index.js";
import { defined } from "../../shared/utils/data.js";
const format = (row: any) => ({ ...row, _id: row.id });
export class OrganizationPositionService {
  static list(organizationId: string) {
    return db.organizationPosition.findMany({
      where: { organizationId, isActive: true },
      include: { catalogPosition: true },
      orderBy: { name: "asc" },
    });
  }
  static async create(
    organizationId: string,
    data: { name: string; catalogPositionId: string },
  ) {
    return format(
      await db.organizationPosition.create({
        data: { organizationId, ...data, name: data.name.trim() },
      }),
    );
  }
  static async update(
    organizationId: string,
    id: string,
    data: { name?: string | undefined; catalogPositionId?: string | undefined },
  ) {
    return format(
      await db.organizationPosition.update({
        where: { id, organizationId },
        data: defined(data),
      }),
    );
  }
  static async delete(organizationId: string, id: string) {
    await db.organizationPosition.update({
      where: { id, organizationId },
      data: { isActive: false },
    });
    return { message: "Đã ngừng sử dụng bộ phận." };
  }
}
