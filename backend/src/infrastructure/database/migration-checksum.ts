import { createHash } from "node:crypto";

/** Nội dung SQL giống nhau phải có cùng checksum trên Windows và Linux. */
export function migrationChecksums(source: string) {
  const sql = source.replace(/\r\n/g, "\n");
  const hash = (value: string) => createHash("sha256").update(value).digest("hex");
  return { sql, checksum: hash(sql), legacyWindowsChecksum: hash(sql.replace(/\n/g, "\r\n")) };
}
