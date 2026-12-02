import pino from "pino";
import { ENV } from "../../config/env.js";

const devTransport = {
  target: "pino-pretty",
  options: {
    colorize: Boolean(process.stdout.isTTY),
    singleLine: true,
    hideObject: ENV.logLevel !== "debug" && ENV.logLevel !== "trace",
    ignore: "pid,hostname,env,service",
  },
};

export const logger =
  ENV.nodeEnv === "development"
    ? pino({
        level: ENV.logLevel,
        transport: devTransport,
        base: { env: ENV.nodeEnv, service: "workshift-api" },
      })
    : pino({
        level: ENV.logLevel,
        base: { env: ENV.nodeEnv, service: "workshift-api" },
      });

export type Logger = typeof logger;
