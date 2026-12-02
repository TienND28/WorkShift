import { db } from "../../../infrastructure/database/index.js";
import { defined } from "../../../shared/utils/data.js";
import type {
  CreateIndustryInput,
  UpdateIndustryInput,
} from "./industry.schema.js";
const format = (row: any) => ({ ...row, _id: row.id });
export class IndustryService {
  static async create(data: CreateIndustryInput) {
    return format(
      await db.industry.create({
        data: { ...data, code: data.code.toLowerCase() },
      }),
    );
  }
  static async getActive() {
    return (
      await db.industry.findMany({
        where: { isActive: true, isDeleted: false },
        orderBy: { code: "asc" },
      })
    ).map(format);
  }
  static async getAll() {
    return (
      await db.industry.findMany({
        where: { isDeleted: false },
        orderBy: { code: "asc" },
      })
    ).map(format);
  }
  static async getById(id: string, role?: string) {
    return format(
      await db.industry.findFirstOrThrow({
        where: {
          id,
          isDeleted: false,
          ...(role === "ADMIN" ? {} : { isActive: true }),
        },
      }),
    );
  }
  static async update(id: string, data: UpdateIndustryInput) {
    return format(
      await db.industry.update({
        where: { id, isDeleted: false },
        data: defined(data),
      }),
    );
  }
  static async delete(id: string) {
    await db.industry.update({
      where: { id },
      data: { isDeleted: true, isActive: false },
    });
    return true;
  }
}
