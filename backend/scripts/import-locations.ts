import "dotenv/config";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { z } from "zod";
import { getPoolConfig } from "../src/infrastructure/database/pool-config.js";
const item = {
  code: z.number().int().positive(),
  name: z.string().min(1).max(150),
};
const dataset = z.array(
  z.object({
    ...item,
    districts: z.array(z.object({ ...item, wards: z.array(z.object(item)) })),
  }),
);
const provinces = dataset.parse(
  JSON.parse(
    await readFile(
      new URL("../data/vietnam-legacy.json", import.meta.url),
      "utf8",
    ),
  ),
);
if (provinces.length !== 63)
  throw new Error("Danh mục phải có 63 tỉnh, thành phố trước sáp nhập.");
const districts = provinces.flatMap((p) =>
  p.districts.map((d) => ({ ...d, parent: String(p.code) })),
);
const wards = districts.flatMap((d) =>
  d.wards.map((w) => ({ ...w, parent: String(d.code) })),
);
for (const rows of [provinces, districts, wards])
  if (new Set(rows.map((r) => r.code)).size !== rows.length)
    throw new Error("Mã hành chính bị trùng.");
const pool = new Pool({
  ...getPoolConfig(process.env.MIGRATION_DATABASE_URL),
  max: 1,
});
const client = await pool.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(7265081502)");
  await client.query(
    `INSERT INTO province(code,name,"updatedAt") SELECT x.code,x.name,now() FROM jsonb_to_recordset($1::jsonb) AS x(code text,name text) ON CONFLICT(code) DO UPDATE SET name=EXCLUDED.name, "updatedAt"=now()`,
    [
      JSON.stringify(
        provinces.map((p) => ({ code: String(p.code), name: p.name })),
      ),
    ],
  );
  for (const [table, parentTable, parentColumn, rows] of [
    ["district", "province", "provinceId", districts],
    ["ward", "district", "districtId", wards],
  ] as const) {
    await client.query(
      `INSERT INTO ${table}(code,name,"${parentColumn}","updatedAt") SELECT x.code,x.name,p.id,now() FROM jsonb_to_recordset($1::jsonb) AS x(code text,name text,parent text) JOIN ${parentTable} p ON p.code=x.parent ON CONFLICT(code) DO UPDATE SET name=EXCLUDED.name, "${parentColumn}"=EXCLUDED."${parentColumn}", "updatedAt"=now()`,
      [
        JSON.stringify(
          rows.map((r) => ({
            code: String(r.code),
            name: r.name,
            parent: r.parent,
          })),
        ),
      ],
    );
  }
  await client.query("COMMIT");
  console.log(
    JSON.stringify({
      provinces: provinces.length,
      districts: districts.length,
      wards: wards.length,
    }),
  );
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
