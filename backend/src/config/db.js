import mysql from "mysql2/promise";
import { config } from "./env.js";

export const db = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.name,
  waitForConnections: true,
  connectionLimit: 10,
  // Return DATE / TIME / DATETIME as plain strings so we never fight time zones.
  dateStrings: true,
});

export async function testConnection() {
  const connection = await db.getConnection();
  connection.release();
  console.log("Connected to MySQL database!");
}
