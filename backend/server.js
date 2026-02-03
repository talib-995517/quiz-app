import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";

// Fix for ES Module (__dirname)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


import { connectDb } from "./src/db.js";
import { seedDefaultTeacher } from "./src/seed.js";
import { authRouter } from "./src/routes/auth.js";
import { quizzesRouter } from "./src/routes/quizzes.js";
import { submissionsRouter } from "./src/routes/submissions.js";

const app = express();

// Middleware
app.use(express.json({ limit: "1mb" }));

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
  })
);

// Rate limit
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

// Health check
app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

// Routes
app.use("/api/auth", authLimiter, authRouter);
app.use("/api/quizzes", quizzesRouter);
app.use("/api", submissionsRouter);

// Error handler
app.use((err, _req, res, _next) => {
  const status = typeof err?.status === "number" ? err.status : 500;
  const message = err?.message || "Internal server error";

  res.status(status).json({ error: message });
});

// Port
const port = Number(process.env.PORT || 4000);

// Start Server
(async () => {
  try {
    await connectDb();
    await seedDefaultTeacher();

    app.listen(port, () => {
      console.log(`✅ Backend running at http://localhost:${port}`);
    });
  } catch (err) {
    console.error("❌ Server start failed:", err.message);
    process.exit(1);
  }
})();
