import mongoose from "mongoose";
import { OrganizationPosition } from "./organizationPosition.model.js";
import { Position } from "../recruitment/job/position/position.model.js";
import { Job } from "../recruitment/job/model/job.model.js";
import { ConflictError, NotFoundError, BadRequestError } from "../../utils/errors.js";

export class OrganizationPositionService {
  static async list(organizationId: string) {
    const items = await OrganizationPosition.find({
      organizationId: new mongoose.Types.ObjectId(organizationId),
      isActive: true,
    })
      .populate("catalogPositionId", "code name")
      .sort({ name: 1 })
      .lean();

    return items.map((item) => ({
      id: item._id.toString(),
      organizationId: item.organizationId.toString(),
      name: item.name,
      catalogPositionId: item.catalogPositionId ? (item.catalogPositionId as any)._id?.toString() : null,
      isActive: item.isActive,
      catalogPosition: item.catalogPositionId
        ? {
            id: (item.catalogPositionId as any)._id?.toString(),
            code: (item.catalogPositionId as any).code,
            name: (item.catalogPositionId as any).name,
          }
        : null,
    }));
  }

  static async create(
    organizationId: string,
    data: { name: string; catalogPositionId: string }
  ) {
    // 1. Verify catalog position exists
    const catalogPos = await Position.findOne({
      _id: data.catalogPositionId,
      isActive: { $ne: false },
    });
    if (!catalogPos) {
      throw new NotFoundError("Catalog position category not found");
    }

    // 2. Check for duplicate name in this organization
    const trimmedName = data.name.trim();
    const exists = await OrganizationPosition.findOne({
      organizationId: new mongoose.Types.ObjectId(organizationId),
      name: { $regex: new RegExp(`^${trimmedName}$`, "i") },
    });

    if (exists) {
      if (!exists.isActive) {
        // Reactivate
        exists.isActive = true;
        exists.catalogPositionId = new mongoose.Types.ObjectId(data.catalogPositionId);
        await exists.save();
        return exists;
      }
      throw new ConflictError("Bộ phận này đã tồn tại trong tổ chức");
    }

    const created = await OrganizationPosition.create({
      organizationId: new mongoose.Types.ObjectId(organizationId),
      name: trimmedName,
      catalogPositionId: new mongoose.Types.ObjectId(data.catalogPositionId),
      isActive: true,
    });

    return created;
  }

  static async update(
    organizationId: string,
    positionId: string,
    data: { name?: string | undefined; catalogPositionId?: string | undefined }
  ) {
    const item = await OrganizationPosition.findOne({
      _id: positionId,
      organizationId: new mongoose.Types.ObjectId(organizationId),
    });

    if (!item) {
      throw new NotFoundError("Custom position not found in this organization");
    }

    if (data.catalogPositionId) {
      const catalogPos = await Position.findOne({
        _id: data.catalogPositionId,
        isActive: { $ne: false },
      });
      if (!catalogPos) {
        throw new NotFoundError("Catalog position category not found");
      }
      item.catalogPositionId = new mongoose.Types.ObjectId(data.catalogPositionId);
    }

    if (data.name) {
      const trimmedName = data.name.trim();
      if (trimmedName.toLowerCase() !== item.name.toLowerCase()) {
        const exists = await OrganizationPosition.findOne({
          organizationId: new mongoose.Types.ObjectId(organizationId),
          name: { $regex: new RegExp(`^${trimmedName}$`, "i") },
          _id: { $ne: item._id },
        });
        if (exists) {
          throw new ConflictError("Bộ phận này đã tồn tại trong tổ chức");
        }
      }
      item.name = trimmedName;
    }

    await item.save();
    return item;
  }

  static async delete(organizationId: string, positionId: string) {
    const item = await OrganizationPosition.findOne({
      _id: positionId,
      organizationId: new mongoose.Types.ObjectId(organizationId),
    });

    if (!item) {
      throw new NotFoundError("Custom position not found in this organization");
    }

    // Check if any Job references this position
    const jobExists = await Job.findOne({
      organizationPositionId: item._id,
      isActive: true,
    });

    if (jobExists) {
      // Soft delete: just set isActive to false
      item.isActive = false;
      await item.save();
      return { message: "Bộ phận đã bị vô hiệu hóa vì đang được liên kết với tin tuyển dụng." };
    }

    // Hard delete
    await OrganizationPosition.deleteOne({ _id: item._id });
    return { message: "Đã xóa bộ phận thành công." };
  }
}
