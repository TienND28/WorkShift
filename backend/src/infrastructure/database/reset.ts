import { Pool } from "pg";
import { Prisma } from "@prisma/client";
import { ENV } from "../../config/env.js";
import { getPoolConfig } from "./pool-config.js";

if (
  ENV.nodeEnv === "production" ||
  !process.argv.includes("--confirm-empty-database")
) {
  throw new Error(
    "Chỉ làm trống database phát triển khi truyền --confirm-empty-database.",
  );
}
const pool = new Pool({
  ...getPoolConfig(process.env.MIGRATION_DATABASE_URL),
  max: 1,
});
try {
  const names = Prisma.dmmf.datamodel.models
    .filter((m) => m.dbName !== "_workshift_migrations")
    .map((m) => '"' + (m.dbName ?? m.name).replaceAll('"', '""') + '"');
  await pool.query(
    `TRUNCATE TABLE ${names.join(", ")} RESTART IDENTITY CASCADE`,
  );
  console.log(
    "Đã làm trống toàn bộ bảng nghiệp vụ. Schema và lịch sử migration được giữ nguyên.",
  );
} finally {
  await pool.end();
}
