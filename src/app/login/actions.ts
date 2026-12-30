"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { createAdminSession } from "@/lib/auth";

function safeCompare(input: string, expected: string): boolean {
  const inputBuffer = Buffer.from(String(input));
  const expectedBuffer = Buffer.from(String(expected));

  if (inputBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(inputBuffer, expectedBuffer);
}

export async function login(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const expectedPassword = process.env.ADMIN_PASSWORD;

  if (!expectedPassword) {
    redirect("/login?error=ADMIN_PASSWORD is not configured.");
  }

  if (!safeCompare(password, expectedPassword)) {
    redirect("/login?error=Invalid password.");
  }

  await createAdminSession();
  redirect("/admin");
}
