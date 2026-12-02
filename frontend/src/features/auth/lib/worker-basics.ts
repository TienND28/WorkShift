import type { AuthUser } from "../types/auth.types";
export function hasWorkerBasics(user: AuthUser | null): boolean {
  return Boolean(
    user &&
    user.fullName.trim().length >= 2 &&
    user.email &&
    user.dateOfBirth &&
    new Date(user.dateOfBirth) < new Date() &&
    user.phone &&
    /^(0|\+84)[0-9]{9,10}$/.test(user.phone) &&
    ["MALE", "FEMALE", "OTHER"].includes(user.gender ?? ""),
  );
}
