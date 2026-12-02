import { ForbiddenError } from "../../shared/utils/errors.js";

export function assertLoginProfileType(
  existing: readonly string[],
  requested?: "WORKER" | "EMPLOYER",
) {
  if (!requested || existing.length === 0 || existing.includes(requested))
    return;
  const role = existing.includes("EMPLOYER")
    ? "nhà tuyển dụng"
    : "người lao động";
  throw new ForbiddenError(
    `Tài khoản này thuộc cổng ${role}. Vui lòng đăng nhập đúng vai trò.`,
  );
}
