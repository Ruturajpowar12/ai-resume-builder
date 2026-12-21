import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDB() {
  const connection = await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log(`MongoDB connected to ${connection.connection.name}`);
  return connection;
}
