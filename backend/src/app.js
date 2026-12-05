import express from "express";
import cors from "cors";
import helmet from "helmet";
import multer from "multer";
import { config } from "./config/env.js";
import { AVATAR_DIR } from "./utils/files.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import sessionRoutes from "./routes/sessionRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";

const app = express();

if (config.nodeEnv === "production") {
  app.set("trust proxy", 1); // Railway sits behind a proxy
}

// "cross-origin" lets the React app (another origin) display avatar images from this API.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

app.use(
  cors({
    origin: config.frontendUrl.split(",").map((url) => url.trim()),
  })
);

app.use(express.json({ limit: "10kb" }));

// Only approved selfies (random file names) are public. ID photos never are.
app.use("/uploads/avatars", express.static(AVATAR_DIR, { index: false, dotfiles: "deny" }));

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "QRacker API is running." });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/attendance", attendanceRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "API endpoint not found." });
});

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE" ? "Each photo must be 5 MB or smaller." : "Invalid file upload.";
    return res.status(400).json({ success: false, message });
  }
  if (error.status === 413) {
    return res.status(413).json({ success: false, message: "That request is too large." });
  }
  if (error.status === 400) {
    return res.status(400).json({ success: false, message: error.message });
  }
  console.error(error);
  res.status(500).json({ success: false, message: "Server error. Please try again later." });
});

export default app;
