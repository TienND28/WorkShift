import { existsSync } from "node:fs";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { envSchema, type EnvSchema } from "./env.schema.js";

let packageRoot = path.dirname(fileURLToPath(import.meta.url));
while (!existsSync(path.join(packageRoot, "package.json"))) {
  const parent = path.dirname(packageRoot);
  if (parent === packageRoot)
    throw new Error("Backend package root not found.");
  packageRoot = parent;
}
dotenv.config({ path: path.join(packageRoot, ".env"), quiet: true });
export const BACKEND_ROOT = packageRoot;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const invalid = new Set(
    parsed.error.issues.map((issue) => issue.path.join(".")),
  );
  console.error(`Invalid environment settings: ${[...invalid].join(", ")}.`);
  process.exit(1);
}

const env: EnvSchema = parsed.data;

export interface EnvConfig {
  port: number;
  nodeEnv: EnvSchema["NODE_ENV"];
  logLevel: EnvSchema["LOG_LEVEL"];
  databaseUrl: string;
  databasePoolSize: number;
  databaseSchema: string;
  legacyApiEnabled: boolean;
  databaseCaCert?: string;
  mongodbUri?: string;
  jwtSecret: string;
  jwtRefreshSecret: string;
  jwtExpiresIn: string;
  jwtRefreshExpiresIn: string;
  googleClientId?: string;
  googleClientSecret?: string;
  appUrl: string;
  emailFrom: string;
  smtpHost?: string;
  smtpPort: number;
  smtpUser?: string;
  smtpPass?: string;
  smtpSecure: boolean;
  corsOrigin: string;
  swaggerEnabled: boolean;
  aiServiceUrl: string;
  defaultPageSize: number;
  maxPageSize: number;
}

export const ENV: EnvConfig = {
  port: env.PORT,
  nodeEnv: env.NODE_ENV,
  logLevel: env.LOG_LEVEL,
  databaseUrl: env.DATABASE_URL,
  databasePoolSize: env.DATABASE_POOL_SIZE,
  databaseSchema: env.DATABASE_SCHEMA,
  legacyApiEnabled: env.WORKSHIFT_ENABLE_LEGACY_API,
  ...(env.DATABASE_CA_CERT ? { databaseCaCert: env.DATABASE_CA_CERT } : {}),
  ...(env.MONGODB_URI ? { mongodbUri: env.MONGODB_URI } : {}),
  jwtSecret: env.JWT_SECRET,
  jwtRefreshSecret: env.JWT_REFRESH_SECRET ?? env.JWT_SECRET,
  jwtExpiresIn: env.JWT_EXPIRES_IN,
  jwtRefreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
  ...(env.GOOGLE_CLIENT_ID ? { googleClientId: env.GOOGLE_CLIENT_ID } : {}),
  ...(env.GOOGLE_CLIENT_SECRET
    ? { googleClientSecret: env.GOOGLE_CLIENT_SECRET }
    : {}),
  appUrl: env.APP_URL,
  emailFrom: env.EMAIL_FROM,
  ...(env.SMTP_HOST ? { smtpHost: env.SMTP_HOST } : {}),
  smtpPort: env.SMTP_PORT,
  ...(env.SMTP_USER ? { smtpUser: env.SMTP_USER } : {}),
  ...(env.SMTP_PASS ? { smtpPass: env.SMTP_PASS } : {}),
  smtpSecure: env.SMTP_SECURE,
  corsOrigin: env.CORS_ORIGIN,
  swaggerEnabled: env.SWAGGER_ENABLED,
  aiServiceUrl: env.AI_SERVICE_URL,
  defaultPageSize: 10,
  maxPageSize: 100,
};

export const isProduction = (): boolean => ENV.nodeEnv === "production";
export const isDevelopment = (): boolean => ENV.nodeEnv === "development";
export const isTest = (): boolean => ENV.nodeEnv === "test";
