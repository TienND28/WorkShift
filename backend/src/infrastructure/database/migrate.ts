import { Pool } from "pg";
import { readdir, readFile } from "node:fs/promises";
import { migrationChecksums } from "./migration-checksum.js";
import { ENV } from "../../config/env.js";
import { getPoolConfig } from "./pool-config.js";

/** Chỉ tài khoản migration được phép thay đổi cấu trúc database. */
const pool = new Pool({
  ...getPoolConfig(process.env.MIGRATION_DATABASE_URL),
  max: 1,
});
const client = await pool.connect();
try {
  await client.query(`CREATE SCHEMA IF NOT EXISTS "${ENV.databaseSchema}"`);
  await client.query("SELECT pg_advisory_lock(7265081501)");
  await client.query(
    "CREATE TABLE IF NOT EXISTS _workshift_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())",
  );
  const root = new URL("../../../prisma/migrations/", import.meta.url);
  for (const name of (await readdir(root)).sort()) {
    const { sql, checksum, legacyWindowsChecksum } = migrationChecksums(
      await readFile(new URL(`${name}/migration.sql`, root), "utf8"),
    );
    const prior = await client.query(
      "SELECT checksum FROM _workshift_migrations WHERE name=$1",
      [name],
    );
    if (prior.rows[0]) {
      if (![checksum, legacyWindowsChecksum].includes(prior.rows[0].checksum))
        throw new Error(`Migration đã áp dụng bị thay đổi: ${name}`);
      // Chỉ nâng checksum cũ khi nội dung hoàn toàn giống, khác duy nhất EOL.
      if (prior.rows[0].checksum !== checksum) {
        await client.query("UPDATE _workshift_migrations SET checksum=$1 WHERE name=$2", [checksum, name]);
      }
      continue;
    }
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query(
        "INSERT INTO _workshift_migrations(name,checksum) VALUES ($1,$2)",
        [name, checksum],
      );
      await client.query("COMMIT");
      console.log(`Đã áp dụng: ${name}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
  console.log("Schema đã ở phiên bản mới nhất; checksum hợp lệ.");
} catch (error) {
  console.error(
    "Không thể áp dụng migration:",
    error instanceof Error ? error.message : "Lỗi PostgreSQL",
  );
  process.exitCode = 1;
} finally {
  await client.query("SELECT pg_advisory_unlock(7265081501)");
  client.release();
  await pool.end();
}
