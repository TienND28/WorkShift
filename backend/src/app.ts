import "./shared/validation/locale.js";
import express, { type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import path from "path";

import { ENV, BACKEND_ROOT } from "./config/env.js";
import { UPLOADS_ROOT } from "./config/upload.js";

import { setupSwagger } from "./config/swagger.js";
import { httpLogger } from "./infrastructure/logging/index.js";
import {
  exceptionFilter,
  notFoundFilter,
} from "./shared/http/filters/exception.filter.js";
import { buildSuccessResponse } from "./shared/http/response/response.util.js";
import authRoutes from "./modules/auth/auth.routes.js";
import workerProfileRoutes from "./modules/profiles/worker/worker.routes.js";
import employerProfileRoutes from "./modules/profiles/employer/employer.routes.js";
import organizationRoutes from "./modules/organizations/organization.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import locationRoutes from "./modules/locations/location.routes.js";
import catalogRoutes from "./modules/catalog/catalog.routes.js";
import industryRoutes from "./modules/catalog/industries/industry.routes.js";
import positionRoutes from "./modules/catalog/positions/position.routes.js";
import jobPostingPublicRoutes from "./modules/recruitment/jobs/job-posting-public.routes.js";
import chatRoutes from "./modules/chat/chat.routes.js";

import applicationRoutes from "./modules/recruitment/applications/application.routes.js";

const app = express();
const __dirname = BACKEND_ROOT;

app.set("trust proxy", 1);

app.use(helmet({ contentSecurityPolicy: ENV.nodeEnv === "production" }));
app.use(
  cors({
    origin: ENV.corsOrigin.includes(",")
      ? ENV.corsOrigin.split(",").map((o) => o.trim())
      : ENV.corsOrigin,
    credentials: true,
  }),
);

app.use(httpLogger);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

setupSwagger(app);

app.get("/", (req: Request, res: Response) => {
  res.json(
    buildSuccessResponse(
      {
        name: "WorkShift API",
        version: "1.0.0",
        environment: ENV.nodeEnv,
        docs: ENV.swaggerEnabled ? `/api/docs` : null,
      },
      { message: "API WorkShift – Nền tảng việc làm theo ca", req },
    ),
  );
});

// --- API modules ---
app.use("/api/auth", authRoutes); // Đăng nhập, phiên, chọn vai trò onboarding
if (ENV.legacyApiEnabled) {
  app.use("/uploads", express.static(UPLOADS_ROOT));
  app.use("/api/users", userRoutes); // Cập nhật thông tin tài khoản & avatar
  app.use("/api/worker/profile", workerProfileRoutes); // Hồ sơ người lao động
  app.use("/api/employer/profile", employerProfileRoutes); // Hồ sơ nhà tuyển dụng
  app.use("/api/organizations", organizationRoutes); // Tổ chức, thành viên, tin tuyển dụng
  app.use("/api/locations", locationRoutes); // Tỉnh / quận / phường (địa điểm)
  app.use("/api/catalog", catalogRoutes); // Danh mục công khai (ngành, vị trí) cho onboarding
  app.use("/api/industries", industryRoutes); // CRUD ngành nghề (admin)
  app.use("/api/positions", positionRoutes); // CRUD vị trí công việc (admin)
  app.use("/api/job-postings", jobPostingPublicRoutes); // Bảng tin tuyển dụng công khai
  app.use("/api/chat", chatRoutes); // Tin nhắn và cuộc trò chuyện
  app.use("/api/applications", applicationRoutes); // Quy trình ứng tuyển
}

if (ENV.nodeEnv === "production") {
  app.use(express.static(path.join(__dirname, "../frontend/dist")));

  app.use((req, res, next) => {
    if (!req.path.startsWith("/api")) {
      res.sendFile(path.join(__dirname, "../frontend", "dist", "index.html"));
    } else {
      next();
    }
  });
}

app.use(notFoundFilter);
app.use(exceptionFilter);

export default app;
