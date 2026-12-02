import "dotenv/config";
import { spawn } from "node:child_process";
import { Pool } from "pg";
import { getPoolConfig } from "../src/infrastructure/database/pool-config.js";

// Schema tạm độc lập, không ghi dữ liệu mẫu vào schema của ứng dụng.
const schema = `workshift_test_${Date.now()}`;
if (!/^workshift_test_\d+$/.test(schema))
  throw new Error("Tên schema kiểm thử không hợp lệ.");
const pool = new Pool({
  ...getPoolConfig(process.env.MIGRATION_DATABASE_URL),
  max: 1,
});
const run = (args: string[]) =>
  new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, ["--import", "tsx", ...args], {
      stdio: "inherit",
      env: {
        ...process.env,
        DATABASE_URL:
          process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL,
        NODE_ENV: "test",
        DATABASE_SCHEMA: schema,
        RUN_DATABASE_TESTS: "true",
        WORKSHIFT_ENABLE_LEGACY_API: "true",
        SWAGGER_ENABLED: "true",
      },
    });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`Kiểm thử thất bại: ${code}`)),
    );
  });
try {
  await run(["src/infrastructure/database/migrate.ts"]);
  await run(["--test", "tests/integration.test.ts"]);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await pool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  await pool.end();
}
