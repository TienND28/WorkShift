import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";
import { ENV, BACKEND_ROOT } from "../../config/env.js";
import { getPoolConfig } from "./pool-config.js";

const adminUrl = process.env.MIGRATION_DATABASE_URL ?? ENV.databaseUrl;
const pool = new Pool({ ...getPoolConfig(adminUrl), max: 1 });
const role = "workshift_app";
const runtimeUrl = new URL(ENV.databaseUrl);
const password =
  runtimeUrl.username === role
    ? decodeURIComponent(runtimeUrl.password)
    : randomBytes(32).toString("base64url");
const client = await pool.connect();
try {
  await client.query("BEGIN");
  const exists = (
    await client.query("SELECT 1 FROM pg_roles WHERE rolname=$1", [role])
  ).rowCount;
  const sql = (
    await client.query("SELECT format($1::text,$2::text,$3::text) AS command", [
      `${exists ? "ALTER" : "CREATE"} ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD %L`,
      role,
      password,
    ])
  ).rows[0].command;
  await client.query(sql);
  const schema = '"' + ENV.databaseSchema + '"';
  await client.query(`REVOKE CREATE ON SCHEMA ${schema} FROM PUBLIC`);
  await client.query(`GRANT USAGE ON SCHEMA ${schema} TO ${role}`);
  await client.query(
    `GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA ${schema} TO ${role}`,
  );
  await client.query(
    `ALTER DEFAULT PRIVILEGES IN SCHEMA ${schema} GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO ${role}`,
  );
  await client.query(
    `REVOKE ALL ON ${schema}._workshift_migrations FROM ${role}`,
  );
  await client.query(
    `REVOKE UPDATE,DELETE,TRUNCATE ON ${schema}.application_event FROM ${role}`,
  );
  await client.query("COMMIT");
  runtimeUrl.username = role;
  runtimeUrl.password = password;
  const file = path.join(BACKEND_ROOT, ".env");
  let content = await readFile(file, "utf8");
  content = content.replace(
    /^(DATABASE_URL|MIGRATION_DATABASE_URL)=.*\r?\n?/gm,
    "",
  );
  await writeFile(
    file,
    `${content.trimEnd()}\nDATABASE_URL=${runtimeUrl}\nMIGRATION_DATABASE_URL=${adminUrl}\n`,
    "utf8",
  );
  console.log(
    "Đã cấp tài khoản ứng dụng chỉ có quyền dữ liệu; thông tin kết nối được lưu trong .env cục bộ.",
  );
} catch (error) {
  await client.query("ROLLBACK");
  console.error(
    error instanceof Error
      ? error.message
      : "Không thể cấp quyền tài khoản ứng dụng.",
  );
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
