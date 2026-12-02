import { db } from "../../infrastructure/database/index.js";
import { NotFoundError } from "../../shared/utils/errors.js";
const select = { id: true, code: true, name: true } as const;
export const locationService = {
  listProvinces: () =>
    db.province.findMany({ select, orderBy: { name: "asc" } }),
  async listDistrictsByProvince(provinceId: string) {
    if (!(await db.province.findUnique({ where: { id: provinceId } })))
      throw new NotFoundError("Không tìm thấy tỉnh, thành phố.");
    return db.district.findMany({
      where: { provinceId },
      select,
      orderBy: { name: "asc" },
    });
  },
  async listWardsByDistrict(districtId: string) {
    if (!(await db.district.findUnique({ where: { id: districtId } })))
      throw new NotFoundError("Không tìm thấy quận, huyện.");
    return db.ward.findMany({
      where: { districtId },
      select,
      orderBy: { name: "asc" },
    });
  },
};
