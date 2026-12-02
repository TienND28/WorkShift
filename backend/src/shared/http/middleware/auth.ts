import { profileService } from "../../../modules/profiles/profile.service.js";
import { db } from "../../../infrastructure/database/index.js";
import { Request, Response, NextFunction } from "express";
import { verifyToken, JwtPayload, buildJwtPayload } from "../../utils/jwt.js";
import { UnauthorizedError, ForbiddenError } from "../../utils/errors.js";

import { UserStatus } from "../../enums/userStatus.enum.js";
import { UserRole } from "../../../modules/users/user.schema.js";

/**
 * Extend Express Request to include user
 */
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * Authenticate user from JWT token
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new UnauthorizedError("Vui lòng đăng nhập");
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = verifyToken(token);

    // Check if user still exists
    const user = await db.user.findUnique({ where: { id: decoded.userId } });
    if (!user) {
      throw new UnauthorizedError("Tài khoản không còn tồn tại");
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedError("Tài khoản đã bị vô hiệu hóa");
    }

    // Attach user to request
    req.user = buildJwtPayload({
      userId: user.id,
      email: user.email,
      profileTypes: await profileService.getProfileTypesByUserId(user.id),
      isSystemAdmin: user.isSystemAdmin,
    });
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return next(error);
    }
    next(new UnauthorizedError("Phiên đăng nhập không hợp lệ hoặc đã hết hạn"));
  }
};

/**
 * Authorize user based on roles
 * @param allowedRoles - One or more allowed roles
 * @returns Middleware function that checks if user has required role
 *
 * @example
 * router.get('/admin', authenticate, authorize(UserRole.ADMIN), controller.getAdmin);
 * router.post('/create', authenticate, authorize(UserRole.ADMIN, UserRole.BUSINESS), controller.create);
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError("Vui lòng đăng nhập"));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError(
          "Bạn không có quyền truy cập nội dung này",
        ),
      );
    }

    next();
  };
};

/**
 * Optional authentication - doesn't throw error if no token
 * Useful for routes that work both with and without authentication
 *
 * @example
 * router.get('/public', optionalAuth, controller.getPublic); // Works with or without token
 */
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      try {
        const decoded = verifyToken(token);
        // Optionally check if user still exists and is active
        const user = await db.user.findUnique({
          where: { id: decoded.userId },
        });
        if (user && user.status === UserStatus.ACTIVE) {
          req.user = buildJwtPayload({
            userId: user.id,
            email: user.email,
            profileTypes: await profileService.getProfileTypesByUserId(user.id),
            isSystemAdmin: user.isSystemAdmin,
          });
        }
      } catch (error) {
        // Silently ignore token errors for optional auth
      }
    }

    next();
  } catch (error) {
    // Ignore all errors for optional auth
    next();
  }
};
