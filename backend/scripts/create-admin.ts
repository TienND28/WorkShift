import { db } from "../src/infrastructure/database/index.js";
import { registerSchema } from "../src/modules/auth/auth.schema.js";
import { hashPassword } from "../src/shared/utils/password.js";
import { randomUUID } from "node:crypto";

const data = registerSchema.shape.body
  .pick({ email: true, password: true, fullName: true })
  .parse({
    email: process.env.WORKSHIFT_ADMIN_EMAIL,
    password: process.env.WORKSHIFT_ADMIN_PASSWORD,
    fullName: process.env.WORKSHIFT_ADMIN_NAME,
  });

try {
  await db.user.create({
    data: {
      email: data.email,
      fullName: data.fullName,
      username: `admin-${randomUUID().slice(0, 18)}`,
      passwordHash: await hashPassword(data.password),
      isSystemAdmin: true,
    },
  });
  console.log("Đã tạo tài khoản quản trị. Đăng nhập tại /admin/login.");
} catch (error) {
  if (
    typeof error === "object" &&
    error &&
    "code" in error &&
    error.code === "P2002"
  )
    throw new Error("Email hoặc tên tài khoản đã tồn tại.");
  throw error;
} finally {
  await db.$disconnect();
}
