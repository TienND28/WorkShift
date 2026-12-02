import { db } from "../../infrastructure/database/index.js";
export const catalogService = {
  listIndustries: () =>
    db.industry.findMany({
      where: { isActive: true, isDeleted: false },
      orderBy: { name: "asc" },
      select: { id: true, code: true, name: true },
    }),
  listPositions: (industryId?: string) =>
    db.position.findMany({
      where: { isActive: true, ...(industryId ? { industryId } : {}) },
      orderBy: { name: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        industry: { select: { id: true, code: true, name: true } },
      },
    }),
};
