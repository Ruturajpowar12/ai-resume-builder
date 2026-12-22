import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";
import authRoutes from "./routes/authRoutes.js";
import careerReportRoutes from "./routes/careerReportRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import prepRoutes from "./routes/prepRoutes.js";
import progressRoutes from "./routes/progressRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";

const app = express();

app.use(cors({ origin: env.clientOrigin || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use("/api/auth", authRoutes);
app.use("/api/reports", careerReportRoutes);
app.use("/api/health", healthRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/prep", prepRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/resumes", resumeRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
