import mongoose from "mongoose";
import { promises as dns } from "node:dns";
import { env } from "./env.js";

export async function connectDB() {
  let connection;
  try {
    if (env.mongoDnsServers.length > 0) {
      dns.setServers(env.mongoDnsServers);
    }
    await checkSrvDns(env.mongoUri);
    connection = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
  } catch (error) {
    if (isSrvDnsError(error)) {
      throw new Error(
        "MongoDB SRV DNS lookup failed. Check the network DNS resolver and Atlas URI; if SRV queries are blocked, use Atlas's standard (non-SRV) connection string.",
        { cause: error },
      );
    }
    throw error;
  }

  console.log(`MongoDB connected to ${connection.connection.name}`);
  return connection;
}

async function checkSrvDns(uri) {
  if (!uri.startsWith("mongodb+srv://")) return;

  const { hostname } = new URL(uri);
  await dns.resolveSrv(`_mongodb._tcp.${hostname}`);
}

export function isSrvDnsError(error) {
  const pending = [error];
  const visited = new Set();

  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || visited.has(current)) continue;
    visited.add(current);

    const details =
      `${current.syscall ?? ""} ${current.message ?? ""}`.toLowerCase();
    if (details.includes("querysrv") || details.includes("querytxt"))
      return true;

    pending.push(current.cause, current.reason);
  }

  return false;
}
