import type { Request, Response, NextFunction } from "express";
import type { OrganizationMember } from "@prisma/client";
import { assertMember } from "./organization.service.js";
declare global {
  namespace Express {
    interface Request {
      organizationMember?: OrganizationMember;
    }
  }
}
export const RECRUITING_ROLES = new Set(["OWNER", "ADMIN", "RECRUITER"]);
const guard =
  (roles?: string[]) => (req: Request, _res: Response, next: NextFunction) => {
    assertMember(req.user!.userId, String(req.params.organizationId), roles)
      .then((member) => {
        req.organizationMember = member;
        next();
      })
      .catch(next);
  };
export const requireOrganizationManager = guard(["OWNER", "ADMIN"]);
export const requireOrganizationRecruiter = guard([...RECRUITING_ROLES]);
export const requireOrganizationMember = guard();
