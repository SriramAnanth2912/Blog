import { headers } from "next/headers";
import { query } from "./db";
import { hashIp } from "./utils";

const MAX_ATTEMPTS = 5;

async function clientHash() {
  const h = await headers();
  return hashIp(h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown");
}

/** Records an attempt and reports whether this IP is still under the limit. */
export async function takeLoginAttempt(): Promise<boolean> {
  // Created here too, so existing deployments need no manual migration.
  await query(`create table if not exists login_attempts (
    ip_hash text not null, created_at timestamptz not null default now())`);
  const ip = await clientHash();
  await query(`delete from login_attempts where created_at < now() - interval '15 minutes'`);
  await query(`insert into login_attempts (ip_hash) values ($1)`, [ip]);
  const rows = await query<{ count: number }>(
    `select count(*)::int as count from login_attempts where ip_hash = $1`,
    [ip]
  );
  return rows[0].count <= MAX_ATTEMPTS;
}

export async function clearLoginAttempts() {
  await query(`delete from login_attempts where ip_hash = $1`, [await clientHash()]);
}
