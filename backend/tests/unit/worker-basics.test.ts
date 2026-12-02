import { test } from "node:test";
import assert from "node:assert/strict";
import { hasWorkerBasics } from "../../src/modules/profiles/worker/worker-basics.policy.js";
import { updateUserSchema } from "../../src/modules/users/user.update.schema.js";
test("Ứng tuyển chỉ cần thông tin liên hệ cơ bản, không cần khu vực và lịch rảnh", () => {
  const basic = {
    fullName: "Người lao động",
    email: "worker@test.invalid",
    phone: "0900000000",
    gender: "OTHER",
    dateOfBirth: new Date("2000-01-01"),
  };
  assert.equal(hasWorkerBasics(basic), true);
  for (const missing of [
    { phone: null },
    { dateOfBirth: null },
    { gender: null },
    { gender: "ANY" },
    { phone: "123" },
  ])
    assert.equal(hasWorkerBasics({ ...basic, ...missing }), false);
});
test("Ngày sinh từ chối ngày không tồn tại và ngày trong tương lai", () => {
  for (const dateOfBirth of ["2000-02-30", "2999-01-01"])
    assert.equal(
      updateUserSchema.safeParse({ body: { dateOfBirth } }).success,
      false,
    );
  assert.equal(
    updateUserSchema.safeParse({ body: { dateOfBirth: "2000-02-29" } }).success,
    true,
  );
});
