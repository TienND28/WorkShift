import { type Request, type Response, type NextFunction } from "express";
import { ApiMessages } from "../../shared/constants/index.js";
import {
  sendCreated,
  sendSuccess,
} from "../../shared/http/response/response.util.js";
import { OrganizationPositionService } from "./organization-position.service.js";
import type {
  CreateOrganizationPositionInput,
  UpdateOrganizationPositionInput,
} from "./organization.schema.js";

export const OrganizationPositionController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const organizationId = String(req.params.organizationId);
      const result = await OrganizationPositionService.list(organizationId);
      return sendSuccess(res, result, ApiMessages.RESOURCE_FETCHED);
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const organizationId = String(req.params.organizationId);
      const data: CreateOrganizationPositionInput = req.body;
      const result = await OrganizationPositionService.create(
        organizationId,
        data,
      );
      return sendCreated(res, result, ApiMessages.RESOURCE_CREATED);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const organizationId = String(req.params.organizationId);
      const positionId = String(req.params.positionId);
      const data: UpdateOrganizationPositionInput = req.body;
      const result = await OrganizationPositionService.update(
        organizationId,
        positionId,
        data,
      );
      return sendSuccess(res, result, ApiMessages.RESOURCE_UPDATED);
    } catch (err) {
      next(err);
    }
  },

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const organizationId = String(req.params.organizationId);
      const positionId = String(req.params.positionId);
      const result = await OrganizationPositionService.delete(
        organizationId,
        positionId,
      );
      return sendSuccess(res, null, result.message);
    } catch (err) {
      next(err);
    }
  },
};
