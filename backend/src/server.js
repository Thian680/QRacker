import app from "./app.js";
import { config } from "./config/env.js";
import { testConnection } from "./config/db.js";
import { ensureUploadDirs } from "./utils/files.js";

try {
  await ensureUploadDirs();
  await testConnection();
} catch (error) {
  console.error("Startup failed:", error.message);
  process.exit(1);
}

app.listen(config.port, () => {
  console.log("---------------------------");
  console.log("      QRACKER IS ONLINE");
  console.log("---------------------------");
  console.log(`Server running at http://localhost:${config.port}`);
  console.log(`Environment: ${config.nodeEnv}`);
});
