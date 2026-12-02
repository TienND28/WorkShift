import { ENV } from "../src/config/env.js";
import { db, transaction } from "../src/infrastructure/database/index.js";
import { ensureProfile } from "../src/modules/profiles/profile.service.js";
import { ProfileType } from "../src/shared/enums/profileType.enum.js";
import { comparePassword, hashPassword } from "../src/shared/utils/password.js";

const targets = ["localhost", "127.0.0.1", "[::1]"];
if (
  ENV.nodeEnv === "production" ||
  !targets.includes(new URL(ENV.databaseUrl).hostname)
)
  throw new Error("Tài khoản mẫu chỉ được tạo trên PostgreSQL cục bộ.");

const password = "WorkShift#Demo2026";
const accounts = [
  {
    username: "workshift-demo-worker",
    fullName: "Nguyễn Minh Anh",
    type: ProfileType.WORKER,
  },
  {
    username: "workshift-demo-employer",
    fullName: "Trần Gia Hân",
    type: ProfileType.EMPLOYER,
  },
] as const;

try {
  const passwordHash = await hashPassword(password);
  await transaction(async (tx) => {
    for (const { username, fullName, type } of accounts) {
      const email = `${username}@example.test`;
      const existing = await tx.user.findUnique({
        where: { email },
        include: { profiles: true },
      });
      if (existing) {
        const matches =
          existing.username === username &&
          !existing.isSystemAdmin &&
          existing.status === "ACTIVE" &&
          existing.profiles.length === 1 &&
          existing.profiles[0]?.type === type &&
          existing.passwordHash &&
          (await comparePassword(password, existing.passwordHash));
        if (!matches)
          throw new Error(`Tài khoản ${email} đã tồn tại với cấu hình khác.`);
        continue;
      }
      const user = await tx.user.create({
        data: { username, email, fullName, passwordHash },
      });
      await ensureProfile(tx, user.id, type);
    }
  });
  console.log("Đã chuẩn bị hai tài khoản mẫu.");
} finally {
  await db.$disconnect();
}
