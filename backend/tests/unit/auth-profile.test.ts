import { test } from "node:test";
import assert from "node:assert/strict";
import { assertLoginProfileType } from "../../src/modules/auth/auth.policy.js";
import { googleAuthSchema } from "../../src/modules/auth/auth.schema.js";

test("Đăng nhập theo vai trò chỉ chấp nhận vai trò có thật", () => {
  assert.equal(
    googleAuthSchema.safeParse({
      body: { idToken: "a".repeat(30), profileType: "ADMIN" },
    }).success,
    false,
  );
  assert.equal(
    googleAuthSchema.safeParse({
      body: { idToken: "a".repeat(30), profileType: "WORKER" },
    }).success,
    true,
  );
});
test("Đăng nhập không tự cấp thêm vai trò cho tài khoản đang tồn tại", () => {
  assert.doesNotThrow(() => assertLoginProfileType([], "WORKER"));
  assert.doesNotThrow(() => assertLoginProfileType(["EMPLOYER"], "EMPLOYER"));
  assert.doesNotThrow(() => assertLoginProfileType(["WORKER"]));
  assert.throws(
    () => assertLoginProfileType(["WORKER"], "EMPLOYER"),
    /đúng vai trò/,
  );
  assert.throws(
    () => assertLoginProfileType(["EMPLOYER"], "WORKER"),
    /đúng vai trò/,
  );
});
