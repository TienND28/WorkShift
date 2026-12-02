import { MongoClient } from "mongodb";
import { ENV } from "../../config/env.js";

let client: MongoClient | undefined;

export async function connectMongo(): Promise<boolean> {
  if (!ENV.mongodbUri) return false;
  if (client) return true;

  const candidate = new MongoClient(ENV.mongodbUri, {
    appName: "WorkShift",
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 8000,
  });
  try {
    await candidate.db().command({ ping: 1 });
    client = candidate;
    return true;
  } catch (error) {
    await candidate.close();
    throw error;
  }
}

export async function disconnectMongo() {
  const connected = client;
  client = undefined;
  await connected?.close();
}
