import mongoose from "mongoose";
import { env } from "./env.js";
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

export async function connectDB() {
  const connection = await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log(`MongoDB connected to ${connection.connection.name}`);
  return connection;
}
