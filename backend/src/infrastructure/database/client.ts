import { PrismaClient, Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { ENV } from "../../config/env.js";
import { getPoolConfig } from "./pool-config.js";

const adapter = new PrismaPg(getPoolConfig(), { schema: ENV.databaseSchema });
export const db = new PrismaClient({ adapter, log: ["warn"] });
export type Transaction = Prisma.TransactionClient;
export async function transaction<T>(
  work: (tx: Transaction) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(work, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 10_000,
        timeout: 20_000,
      });
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== "P2034" ||
        attempt >= 3
      )
        throw error;
    }
  }
}
