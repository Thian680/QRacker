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
await connection.end();

console.log(`Database "${config.db.name}" is ready.`);
