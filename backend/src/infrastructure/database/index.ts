import { db } from "./client.js";
export { db, transaction, type Transaction } from "./client.js";
export async function connectDB() {
  await db.$connect();
  await db.$queryRaw`SELECT 1`;
}
export const disconnectDB = () => db.$disconnect();
