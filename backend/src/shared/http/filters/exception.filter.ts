import type { Request, Response, NextFunction } from "express";
import { ApiError, ValidationError } from "../../utils/errors.js";
import { HttpStatus, ApiMessages } from "../../constants/index.js";
import { isDevelopment } from "../../../config/env.js";
import { logger } from "../../../infrastructure/logging/index.js";
import { buildErrorResponse } from "../response/response.util.js";

/**
 * Global exception filter — maps errors to unified API error response.
 */
export const exceptionFilter = (
  err: Error | ApiError,
  req: Request,
  res: Response,
  _next: NextFunction,
): Response => {
  const logPayload = {
    requestId: req.id,
    method: req.method,
    path: req.originalUrl,
    message: err.message,
    ...(err instanceof ValidationError && { errors: err.errors }),
    ...(isDevelopment() && { stack: err.stack }),
  };

  if (err instanceof ApiError && err.isOperational) {
    logger.debug(logPayload, "Operational error");
  } else {
    logger.error(logPayload, "Unhandled error");
  }

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json(
      buildErrorResponse(err.message, {
        statusCode: err.statusCode,
        ...(err instanceof ValidationError && err.errors !== undefined
          ? { errors: err.errors }
          : {}),
        ...(isDevelopment() && err.stack ? { stack: err.stack } : {}),
        req,
      }),
    );
  }

  if (err.name === "ValidationError") {
    return res.status(HttpStatus.UNPROCESSABLE_ENTITY).json(
      buildErrorResponse(ApiMessages.VALIDATION_ERROR, {
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        errors: err.message,
        req,
      }),
    );
  }

  const code = (err as { code?: string }).code;
  const known: Record<string, [number, string]> = {
    P2002: [409, "Dữ liệu đã tồn tại."],
    P2003: [422, "Dữ liệu tham chiếu không hợp lệ hoặc đang được sử dụng."],
    P2025: [404, "Không tìm thấy dữ liệu cần xử lý."],
    P2034: [409, "Dữ liệu vừa thay đổi bởi yêu cầu khác. Vui lòng thử lại."],
    P2004: [422, "Dữ liệu không đáp ứng ràng buộc nghiệp vụ."],
    P2023: [400, "Mã định danh không hợp lệ."],
  };
  if (code && known[code]) {
    const [status, message] = known[code]!;
    return res
      .status(status)
      .json(buildErrorResponse(message, { statusCode: status, req }));
  }
  if (err.message.includes("23514"))
    return res
      .status(422)
      .json(
        buildErrorResponse("Dữ liệu không đáp ứng ràng buộc nghiệp vụ.", {
          statusCode: 422,
          req,
        }),
      );

  if (err.name === "JsonWebTokenError") {
    return res.status(HttpStatus.UNAUTHORIZED).json(
      buildErrorResponse(ApiMessages.INVALID_TOKEN, {
        statusCode: HttpStatus.UNAUTHORIZED,
        req,
      }),
    );
  }

  if (err.name === "TokenExpiredError") {
    return res.status(HttpStatus.UNAUTHORIZED).json(
      buildErrorResponse("Phiên đăng nhập đã hết hạn", {
        statusCode: HttpStatus.UNAUTHORIZED,
        req,
      }),
    );
  }

  return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(
    buildErrorResponse(ApiMessages.INTERNAL_ERROR, {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      ...(isDevelopment() ? { stack: err.message } : {}),
      req,
    }),
  );
};

export const notFoundFilter = (req: Request, res: Response): Response => {
  logger.warn(
    { requestId: req.id, path: req.originalUrl, method: req.method },
    "Route not found",
  );

  return res.status(HttpStatus.NOT_FOUND).json(
    buildErrorResponse(ApiMessages.NOT_FOUND, {
      statusCode: HttpStatus.NOT_FOUND,
      errors: { path: req.originalUrl },
      req,
    }),
  );
};
