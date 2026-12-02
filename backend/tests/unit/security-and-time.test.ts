import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { shiftInstants } from "../../src/shared/utils/data.js";
import { generateTokens, verifyToken, verifyRefreshToken } from "../../src/shared/utils/jwt.js";
import { idSchema } from "../../src/shared/schemas/id.schema.js";
import { migrationChecksums } from "../../src/infrastructure/database/migration-checksum.js";

test("Checksum tương thích LF/CRLF nhưng phát hiện SQL bị sửa", () => {
  const linux = migrationChecksums("SELECT 1;\nSELECT 2;\n");
  const windows = migrationChecksums("SELECT 1;\r\nSELECT 2;\r\n");
  assert.equal(linux.checksum, windows.checksum);
  assert.notEqual(linux.checksum, migrationChecksums("SELECT 3;\nSELECT 2;\n").checksum);
});

test("Ca qua đêm và mốc 24:00 giữ đúng ngày giờ Việt Nam", () => {
  const date = new Date("2026-11-05T00:00:00Z");
  const overnight = shiftInstants(date, "22:00", "02:00");
  assert.equal(overnight.startsAt.toISOString(), "2026-11-05T15:00:00.000Z");
  assert.equal(overnight.endsAt.toISOString(), "2026-11-05T19:00:00.000Z");
  assert.equal(shiftInstants(date,"16:00","24:00").endsAt.toISOString(), "2026-11-05T17:00:00.000Z");
});
test("Access token và refresh token không thể dùng thay thế nhau", () => {
  const payload = { userId: randomUUID(), email: "test@example.invalid", profileTypes: [], isSystemAdmin: false, role: "worker" as const };
  const first = generateTokens(payload), second = generateTokens(payload);
  assert.equal(verifyToken(first.accessToken).userId, payload.userId);
  assert.equal(verifyRefreshToken(first.refreshToken).userId, payload.userId);
  assert.throws(() => verifyToken(first.refreshToken));
  assert.throws(() => verifyRefreshToken(first.accessToken));
  assert.notEqual(first.refreshToken, second.refreshToken);
});
test("API chỉ nhận UUID, từ chối ObjectId và đầu vào SQL", () => {
  assert.ok(idSchema.safeParse(randomUUID()).success);
  assert.equal(idSchema.safeParse("6a151cef6c97cfd12461176e").success, false);
  assert.equal(idSchema.safeParse("'; DROP TABLE user; --").success, false);
});
