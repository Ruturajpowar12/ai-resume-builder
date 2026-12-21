import app from "./app.js";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";

async function startServer() {
  try {
    if (!env.jwtSecret) {
      throw new Error("JWT_SECRET must be set in the server environment");
    }

    await connectDB();
    const server = app.listen(env.port, '0.0.0.0');
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });

    server.on("error", (error) => {
      console.error(`CareerPilot AI API server error: ${error.message}`);
      process.exitCode = 1;
    });
    console.log(`CareerPilot AI API listening on port ${env.port}`);
  } catch (error) {
    if (error.code === "EADDRINUSE") {
      console.error(
        `Port ${env.port} is already in use. Stop the other server or set a different PORT.`,
      );
    } else {
      console.error(`Could not start CareerPilot AI API: ${error.message}`);
    }

    await mongoose.disconnect().catch(() => {});
    process.exitCode = 1;
  }
}

startServer();
