// Creates the database (if missing) and all tables. Run with: npm run db:init
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import { config } from "../config/env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (!/^[A-Za-z0-9_]+$/.test(config.db.name)) {
  throw new Error("DB_NAME may only contain letters, numbers, and underscores.");
}

const schema = await fs.readFile(path.resolve(__dirname, "../../database/schema.sql"), "utf8");

const connection = await mysql.createConnection({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  multipleStatements: true,
});

await connection.query(
  `CREATE DATABASE IF NOT EXISTS \`${config.db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
);
await connection.query(`USE \`${config.db.name}\``);
await connection.query(schema);

// Adds the consent column to databases created before it existed. Safe to run on every deploy.
const [columns] = await connection.query(
  `SELECT COLUMN_NAME FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'privacy_consent_at'`,
  [config.db.name]
);
if (columns.length === 0) {
  await connection.query("ALTER TABLE users ADD COLUMN privacy_consent_at DATETIME NULL");
  console.log("Added users.privacy_consent_at");
}

await connection.end();

console.log(`Database "${config.db.name}" is ready.`);
