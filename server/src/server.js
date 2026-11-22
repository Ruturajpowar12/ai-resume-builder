import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  try {
    if (!env.jwtSecret) {
      throw new Error('JWT_SECRET must be set in the server environment');
    }

    await connectDB();
    app.listen(env.port, () => {
      console.log(`CareerPilot AI API listening on port ${env.port}`);
    });
  } catch (error) {
    console.error(`Could not start CareerPilot AI API: ${error.message}`);
    process.exitCode = 1;
  }
}

startServer();
