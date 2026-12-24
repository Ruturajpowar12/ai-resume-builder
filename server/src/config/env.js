import dotenv from "dotenv";

// Load local environment variables once before the application starts.
dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 3000,
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri:
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/careerpilot_ai",
  mongoDnsServers: (process.env.MONGODB_DNS_SERVERS || "")
    .split(",")
    .map((server) => server.trim())
    .filter(Boolean),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  mailHost: process.env.MAIL_HOST || "",
  mailPort: Number(process.env.MAIL_PORT) || 587,
  mailUser: process.env.MAIL_USER || "",
  mailPassword: process.env.MAIL_PASSWORD || "",
  mailFrom: process.env.MAIL_FROM || process.env.MAIL_USER || "",
  llmBaseUrl: process.env.LLM_BASE_URL || "https://api.openai.com/v1",
  llmApiKey: process.env.LLM_API_KEY || "",
  llmModel: process.env.LLM_MODEL || "",
  llmTimeoutMs: Number(process.env.LLM_TIMEOUT_MS) || 30000,
  llmMaxRetries: Number(process.env.LLM_MAX_RETRIES) || 2,
};
