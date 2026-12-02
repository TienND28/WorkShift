import swaggerUi from "swagger-ui-express";
import type { Express } from "express";
import { ENV } from "./env.js";

const publicRoles = ["WORKER", "EMPLOYER"];
const passwordProperties = {
  email: { type: "string", format: "email", maxLength: 254 },
  password: {
    type: "string",
    format: "password",
    description: "Tối đa 72 byte UTF-8.",
  },
};
const ref = (name: string) => ({ $ref: "#/components/schemas/" + name });
const json = (schema: object) => ({ "application/json": { schema } });
const response = (description: string, schema = { type: "object" }) => ({
  description,
  content: json(schema),
});
const body = (
  properties: object,
  required: string[] = Object.keys(properties),
) => ({
  required: required.length > 0,
  content: json({ type: "object", properties, required }),
});
const authorized = { security: [{ bearerAuth: [] }] };
const invalid = response("Dữ liệu không hợp lệ");
const unauthorized = response("Thông tin đăng nhập hoặc phiên không hợp lệ");
const forbidden = response("Tài khoản không có quyền tại cổng này");
const limited = response("Vượt giới hạn số lần thử");
const session = (description: string) => ({
  description,
  content: json({
    type: "object",
    properties: {
      success: { type: "boolean" },
      statusCode: { type: "integer" },
      message: { type: "string" },
      data: ref("Session"),
    },
  }),
});

export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "WorkShift API",
    version: "1.0.0",
    description: "Đăng ký, đăng nhập và quản lý phiên.",
  },
  servers: [{ url: "/api", description: "Máy chủ hiện tại" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas: {
      Session: {
        type: "object",
        properties: {
          user: {
            type: "object",
            properties: {
              id: { type: "string", format: "uuid" },
              email: { type: "string" },
              fullName: { type: "string" },
              profileTypes: {
                type: "array",
                items: { type: "string", enum: publicRoles },
              },
              isSystemAdmin: { type: "boolean" },
            },
          },
          accessToken: { type: "string" },
          refreshToken: { type: "string" },
        },
      },
    },
  },
  paths: {
    "/auth/register": {
      post: {
        summary: "Đăng ký bằng email",
        requestBody: body({
          ...passwordProperties,
          password: { ...passwordProperties.password, minLength: 12 },
          fullName: { type: "string", minLength: 2, maxLength: 120 },
          profileType: { type: "string", enum: publicRoles },
        }),
        responses: {
          201: session("Đã tạo tài khoản"),
          409: response("Tài khoản đã tồn tại"),
          422: invalid,
          429: limited,
        },
      },
    },
    "/auth/login": {
      post: {
        summary: "Đăng nhập bằng email và mật khẩu",
        requestBody: body({
          ...passwordProperties,
          profileType: { type: "string", enum: [...publicRoles, "ADMIN"] },
        }),
        responses: {
          200: session("Đã đăng nhập"),
          401: unauthorized,
          403: forbidden,
          422: invalid,
          429: limited,
        },
      },
    },
    "/auth/google": {
      post: {
        summary: "Đăng nhập bằng Google",
        requestBody: body(
          {
            idToken: { type: "string" },
            profileType: { type: "string", enum: publicRoles },
          },
          ["idToken"],
        ),
        responses: {
          200: session("Đã đăng nhập"),
          400: response("Google chưa được cấu hình"),
          401: unauthorized,
          403: forbidden,
          422: invalid,
          429: limited,
        },
      },
    },
    "/auth/me": {
      get: {
        ...authorized,
        summary: "Xem tài khoản hiện tại",
        responses: { 200: response("Thông tin tài khoản"), 401: unauthorized },
      },
    },
    "/auth/select-profile-type": {
      post: {
        ...authorized,
        summary: "Chọn vai trò cho tài khoản chưa có vai trò",
        requestBody: body({
          profileType: { type: "string", enum: publicRoles },
        }),
        responses: {
          200: session("Đã chọn vai trò"),
          400: response("Tài khoản đã có vai trò"),
          401: unauthorized,
          422: invalid,
        },
      },
    },
    "/auth/refresh": {
      post: {
        summary: "Làm mới phiên đăng nhập",
        requestBody: body({ refreshToken: { type: "string" } }),
        responses: {
          200: session("Đã cấp mã phiên mới"),
          401: unauthorized,
          422: invalid,
        },
      },
    },
    "/auth/logout": {
      post: {
        ...authorized,
        summary: "Đăng xuất",
        requestBody: body({ refreshToken: { type: "string" } }, []),
        responses: {
          200: response("Đã đăng xuất"),
          401: unauthorized,
          422: invalid,
        },
      },
    },
  },
};

export function setupSwagger(app: Express) {
  if (!ENV.swaggerEnabled) return;
  app.get("/api/docs.json", (_req, res) => res.json(swaggerSpec));
  app.use(
    "/api/docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customSiteTitle: "Tài liệu API WorkShift",
    }),
  );
}
