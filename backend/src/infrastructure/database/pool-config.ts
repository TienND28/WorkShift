import type { PoolConfig } from "pg";
import { readFileSync } from "node:fs";
import { ENV } from "../../config/env.js";

export function getPoolConfig(connectionString = ENV.databaseUrl): PoolConfig {
  const url = new URL(connectionString);
  const sslMode = url.searchParams.get("sslmode");
  url.searchParams.delete("sslmode");
  const local = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  if (!local && sslMode === "disable")
    throw new Error("Kết nối PostgreSQL từ xa phải dùng TLS.");
  if (!local && ENV.nodeEnv === "production" && !ENV.databaseCaCert)
    throw new Error(
      "Cần DATABASE_CA_CERT để xác minh máy chủ PostgreSQL khi triển khai production.",
    );
  return {
    options: `-c search_path=${ENV.databaseSchema},public -c timezone=UTC`,
    connectionString: url.toString(),
    max: ENV.databasePoolSize,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
    ssl:
      local && sslMode !== "require"
        ? false
        : {
            rejectUnauthorized:
              Boolean(ENV.databaseCaCert) || sslMode !== "require",
            ...(ENV.databaseCaCert
              ? { ca: readFileSync(ENV.databaseCaCert, "utf8") }
              : {}),
          },
  };
}
