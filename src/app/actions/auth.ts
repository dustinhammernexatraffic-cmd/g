"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { consumePasswordReset, createPasswordReset, endAllSessions, endSession, safeNext, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { simpleEmail } from "@/lib/email";
import { emailField, parseForm, passwordField, phoneField, required, type FormState } from "@/lib/form";
import { hashPassword, verifyPassword } from "@/lib/password";
import { allow } from "@/lib/rate-limit";
import { users } from "@/lib/schema";
import { getSettings } from "@/lib/settings";

// Checked when the email is unknown, so both cases take the same time.
let decoy: Promise<string> | null = null;

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parseForm(z.object({ email: emailField, password: z.string().min(1, "Enter your password.").max(200), next: z.string().optional() }), form);
  if (state) return state;
  const values = { email: data.email };
  if (!(await allow("login", 30, 15)) || !(await allow("login", 8, 15, data.email))) return { ok: false, message: "Too many attempts. Please wait 15 minutes and try again.", values };
  const [user] = await db.select().from(users).where(eq(users.email, data.email)).limit(1);
  const good = await verifyPassword(data.password, user?.passwordHash ?? (await (decoy ??= hashPassword("not a real account"))));
  if (!user || !good || user.blocked) return { ok: false, message: "That email and password do not match.", values };
  await startSession(user.id);
  redirect(safeNext(data.next, user.role === "admin" ? "/admin" : "/account"));
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const schema = z.object({ name: required("Your name"), email: emailField, phone: z.union([z.literal(""), phoneField]).optional(), password: passwordField, next: z.string().optional() });
  const { data, state } = parseForm(schema, form);
  if (state) return state;
  const values = { name: data.name, email: data.email, phone: data.phone ?? "" };
  if (!(await allow("register", 10, 60))) return { ok: false, message: "Too many attempts. Please try again later.", values };
  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, data.email)).limit(1);
  if (exists) return { ok: false, message: "Please check the marked fields.", errors: { email: "There is already an account with this email. Sign in instead." }, values };
  const [user] = await db.insert(users).values({ name: data.name, email: data.email, phone: data.phone || null, passwordHash: await hashPassword(data.password) }).returning();
  const s = await getSettings();
  await simpleEmail(user.email, `Welcome to ${s.brandName}`, "Your account is ready", [`Hello ${user.name}, thank you for creating an account.`, "You can now save addresses, follow orders and keep a wishlist on any device."]);
  await startSession(user.id);
  redirect(safeNext(data.next));
}

export async function logout() {
  await endSession();
  redirect("/");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parseForm(z.object({ email: emailField }), form);
  if (state) return state;
  // The answer is the same whether or not the account exists.
  const done = { ok: true, message: "If there is an account for that email, we have sent a link to set a new password. It works for one hour." };
  if (!(await allow("reset", 5, 60))) return done;
  const [user] = await db.select().from(users).where(eq(users.email, data.email)).limit(1);
  if (user)
    await simpleEmail(
      user.email, "Set a new password", "Set a new password",
      ["We received a request to reset your password. The link works for one hour.", "If you did not ask for this, you can ignore this email."],
      { label: "Choose a new password", href: await createPasswordReset(user.id) },
    );
  return done;
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parseForm(z.object({ token: z.string().min(10), password: passwordField }), form);
  if (state) return state;
  if (!(await allow("reset-set", 10, 30))) return { ok: false, message: "Too many attempts. Please wait and try again." };
  const userId = await consumePasswordReset(data.token);
  if (!userId) return { ok: false, message: "This link has expired or was already used. Please ask for a new one." };
  await db.update(users).set({ passwordHash: await hashPassword(data.password) }).where(eq(users.id, userId));
  await endAllSessions(userId);
  await startSession(userId);
  redirect("/account");
}
