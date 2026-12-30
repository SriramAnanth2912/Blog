import { Client } from "@neondatabase/serverless";
import fs from "node:fs";
import path from "node:path";

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

if (!connectionString) {
  console.error("Missing DATABASE_URL environment variable.");
  process.exit(1);
}

const schemaPath = path.join(process.cwd(), "sql", "schema.sql");
const schema = fs.readFileSync(schemaPath, "utf8");

const client = new Client({ connectionString });

try {
  await client.connect();
  await client.query(schema);
  console.log("Database initialized successfully.");
} catch (error) {
  console.error("Database initialization failed.");
  console.error(error);
  process.exit(1);
} finally {
  await client.end();
}
