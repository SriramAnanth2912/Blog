import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let sql: NeonQueryFunction<false, false> | null = null;

function getConnectionString(): string {
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

  if (!connectionString) {
    throw new Error("Missing DATABASE_URL or POSTGRES_URL environment variable.");
  }

  return connectionString;
}

export function getSql() {
  if (!sql) {
    sql = neon(getConnectionString());
  }

  return sql;
}

export async function query<T = Record<string, any>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const client = getSql();
  const rows = await client.query(text, params);
  return rows as T[];
}
