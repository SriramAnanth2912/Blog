"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { createAdminSession } from "@/lib/auth";
import { clearLoginAttempts, takeLoginAttempt } from "@/lib/loginLimit";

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
    redirect("/login?error=config");
  }

  if (!(await takeLoginAttempt())) {
    redirect("/login?error=limited");
  }

  if (!safeCompare(password, expectedPassword)) {
    redirect("/login?error=invalid");
  }

  await clearLoginAttempts();
  await createAdminSession();
  redirect("/admin");
}
