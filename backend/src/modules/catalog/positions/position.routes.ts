import { Router } from "express";

import { idParamSchema } from "../../../shared/schemas/id-param.schema.js";

import {
  adminGuard,
  authGuard,
} from "../../../shared/http/middleware/guards.js";

import { validate } from "../../../shared/validation/validation.pipe.js";

import { PositionController } from "./position.controller.js";

import {
  createPositionSchema,
  updatePositionSchema,
} from "./position.schema.js";

/** /api/positions — quản trị vị trí công việc (gắn với industryId) */

const router = Router();

// Vị trí đang hoạt động; ?industryId=... lọc theo ngành

router.get("/", PositionController.getActive);

// Tất cả vị trí (admin)

router.get("/admin/all", authGuard(), adminGuard(), PositionController.getAll);

// Chi tiết vị trí

router.get(
  "/:id",

  validate(idParamSchema()),

  PositionController.getById,
);

// Tạo vị trí mới trong một ngành (admin)

router.post(
  "/",

  authGuard(),

  adminGuard(),

  validate(createPositionSchema),

  PositionController.create,
);

// Cập nhật vị trí (admin)

router.put(
  "/:id",

  authGuard(),

  adminGuard(),

  validate(updatePositionSchema),

  PositionController.update,
);

// Xóa / vô hiệu vị trí (admin)

router.delete(
  "/:id",

  authGuard(),

  adminGuard(),

  validate(idParamSchema()),

  PositionController.delete,
);

export default router;
