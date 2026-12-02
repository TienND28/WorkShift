import "dotenv/config";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { z } from "zod";
import { getPoolConfig } from "../src/infrastructure/database/pool-config.js";

const schema = z
  .array(
    z.object({
      code: z
        .string()
        .min(2)
        .max(50)
        .regex(/^[a-z][a-z0-9_]*$/),
      name: z.string().trim().min(2).max(150),
    }),
  )
  .min(1);
const types = schema.parse(
  JSON.parse(
    await readFile(
      new URL("../data/business-types.json", import.meta.url),
      "utf8",
    ),
  ),
);
if (new Set(types.map((type) => type.code)).size !== types.length)
  throw new Error("Mã loại hình kinh doanh bị trùng.");

const pool = new Pool({
  ...getPoolConfig(process.env.MIGRATION_DATABASE_URL),
  max: 1,
});
const client = await pool.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(7265081503)");
  // Không ghi đè tên hoặc trạng thái đã được quản trị viên chỉnh sửa.
  const inserted = await client.query(
    `
    INSERT INTO industry(code, name, "updatedAt")
    SELECT x.code, x.name, now()
    FROM jsonb_to_recordset($1::jsonb) AS x(code text, name text)
    ON CONFLICT(code) DO NOTHING RETURNING id
  `,
    [JSON.stringify(types)],
  );
  const result = await client.query(
    `
    SELECT id, code, name, "isActive", "isDeleted"
    FROM industry WHERE code = ANY($1::text[]) ORDER BY code
  `,
    [types.map((type) => type.code)],
  );
  if (result.rows.length !== types.length)
    throw new Error("Danh mục loại hình kinh doanh chưa đầy đủ.");
  await client.query("COMMIT");
  console.log(
    JSON.stringify(
      {
        created: inserted.rowCount,
        existing: types.length - (inserted.rowCount ?? 0),
        items: result.rows,
      },
      null,
      2,
    ),
  );
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
