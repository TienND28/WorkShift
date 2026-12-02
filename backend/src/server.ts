import { createServer } from "node:http";
import { once } from "node:events";
import app from "./app.js";
import { ENV } from "./config/env.js";
import { connectDB, disconnectDB } from "./infrastructure/database/index.js";
import {
  connectMongo,
  disconnectMongo,
} from "./infrastructure/database/mongo.js";
import { logger } from "./infrastructure/logging/index.js";
import { chatService } from "./modules/chat/chat.service.js";

const server = createServer(app);
let expiryTimer: ReturnType<typeof setInterval> | undefined;
const closeDatabases = () =>
  Promise.allSettled([disconnectDB(), disconnectMongo()]);
async function start() {
  try {
    await connectDB();
  } catch (error) {
    const database = new URL(ENV.databaseUrl);
    throw new Error(
      `Cannot connect to PostgreSQL (${database.hostname}:${database.port || "5432"}). Check DATABASE_URL and database availability.`,
      { cause: error },
    );
  }
  if (ENV.legacyApiEnabled) {
    await chatService.expirePendingApplications().catch((error: unknown) => {
      throw new Error(
        "Application expiry job failed. Check the database schema.",
        { cause: error },
      );
    });
    let expiring = false;
    expiryTimer = setInterval(() => {
      if (expiring) return;
      expiring = true;
      void chatService
        .expirePendingApplications()
        .catch((error: unknown) => {
          logger.error("Application expiry job failed.");
          logger.debug({ err: error }, "Application expiry error details.");
        })
        .finally(() => {
          expiring = false;
        });
    }, 60_000);
    expiryTimer.unref();
  }
  const listening = once(server, "listening");
  server.listen(ENV.port);
  await listening;
  const address = `http://localhost:${ENV.port}`;
  logger.info(
    `WorkShift API running at ${address}${ENV.swaggerEnabled ? ` | Swagger: ${address}/api/docs` : ""}`,
  );
  try {
    if (await connectMongo()) logger.info("MongoDB connected.");
  } catch {
    logger.warn(
      "MongoDB unavailable. Check MONGODB_URI and Atlas network access.",
    );
  }
}
let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  if (expiryTimer) clearInterval(expiryTimer);
  const timeout = setTimeout(() => process.exit(1), 15_000);
  timeout.unref();
  server.close(async () => {
    await closeDatabases();
    clearTimeout(timeout);
    process.exit(0);
  });
}
process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());
void start().catch(async (error: unknown) => {
  const code = (error as NodeJS.ErrnoException | null)?.code;
  const reason =
    code === "EADDRINUSE"
      ? `Port ${ENV.port} is already in use.`
      : error instanceof Error
        ? (error.message.split(/\r?\n/).find((line) => line.trim()) ??
          "Unknown error.")
        : "Unknown error.";
  logger.fatal(`WorkShift API failed to start: ${reason}`);
  logger.debug({ err: error }, "Startup error details.");
  await closeDatabases();
  process.exitCode = 1;
});
