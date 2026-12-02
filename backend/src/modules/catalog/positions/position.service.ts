import { db } from "../../../infrastructure/database/index.js";
import { defined } from "../../../shared/utils/data.js";
import type {
  CreatePositionInput,
  UpdatePositionInput,
} from "./position.schema.js";
const include = { industry: true } as const;
const format = (p: any) => ({
  ...p,
  _id: p.id,
  industryId: p.industry ? { ...p.industry, _id: p.industry.id } : p.industryId,
});
export class PositionService {
  static async create(data: CreatePositionInput) {
    return format(
      await db.position.create({
        data: { ...data, code: data.code.toLowerCase() },
        include,
      }),
    );
  }
  static async getActive(industryId?: string) {
    return (
      await db.position.findMany({
        where: { isActive: true, ...(industryId ? { industryId } : {}) },
        include,
        orderBy: { name: "asc" },
      })
    ).map(format);
  }
  static async getAll(industryId?: string) {
    return (
      await db.position.findMany({
        where: industryId ? { industryId } : {},
        include,
        orderBy: { name: "asc" },
      })
    ).map(format);
  }
  static async getById(id: string) {
    return format(
      await db.position.findUniqueOrThrow({ where: { id }, include }),
    );
  }
  static async update(id: string, data: UpdatePositionInput) {
    return format(
      await db.position.update({ where: { id }, data: defined(data), include }),
    );
  }
  static async delete(id: string) {
    await db.position.update({ where: { id }, data: { isActive: false } });
    return true;
  }
}
