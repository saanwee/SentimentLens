"use server";

import { redirect } from "next/navigation";
import { createUser, findUserByEmail } from "@/lib/db/users";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession, deleteSession } from "@/lib/session";

export interface AuthFormState {
  error: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function normalizeEmail(formData: FormData): string {
  return String(formData.get("email") ?? "").trim().toLowerCase();
}

export async function signup(_prevState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = normalizeEmail(formData);
  const password = String(formData.get("password") ?? "");

  if (!EMAIL_PATTERN.test(email)) {
    return { error: "Enter a valid email address." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  if (await findUserByEmail(email)) {
    return { error: "An account with that email already exists." };
  }

  let user;
  try {
    user = await createUser(email, await hashPassword(password));
  } catch (err) {
    // Unique-violation race: two signups for the same email landed together.
    if (err instanceof Error && "code" in err && err.code === "23505") {
      return { error: "An account with that email already exists." };
    }
    throw err;
  }

  await createSession({ userId: user.id, email: user.email });
  redirect("/upload");
}

export async function login(_prevState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = normalizeEmail(formData);
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter both an email and a password." };
  }

  const user = await findUserByEmail(email);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Those credentials didn't match." };
  }

  await createSession({ userId: user.id, email: user.email });
  redirect("/upload");
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
