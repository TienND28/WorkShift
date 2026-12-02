export function hasWorkerBasics(user: {
  fullName: string;
  email: string;
  phone: string | null;
  dateOfBirth: Date | null;
  gender: string | null;
}): boolean {
  return Boolean(
    user.fullName.trim().length >= 2 &&
    user.email &&
    user.phone &&
    /^(0|\+84)[0-9]{9,10}$/.test(user.phone) &&
    user.dateOfBirth &&
    user.dateOfBirth < new Date() &&
    ["MALE", "FEMALE", "OTHER"].includes(user.gender ?? ""),
  );
}
