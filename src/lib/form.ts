import { z } from "zod";

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string> };

const text = (max: number, missing?: string) => z.string(missing).trim().max(max, `Please keep this under ${max} characters.`);
export const required = (label: string, max = 120) => text(max, `${label} is needed.`).min(1, `${label} is needed.`);
export const optional = (max = 300) => text(max).optional().transform((v) => v || undefined);
export const emailField = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address, like name@example.com."));
export const phoneField = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number."));
export const passwordField = z.string().min(10, "Use at least 10 characters.").max(200, "That password is too long.");

export const addressSchema = z.object({
  name: required("Full name"),
  phone: phoneField,
  line1: required("Address", 200),
  line2: optional(200),
  city: required("City", 80),
  state: required("State", 80),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code."),
});

export const typedValues = (form: FormData) => {
  const raw: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string" && !k.startsWith("$ACTION")) raw[k] = v;
  return raw;
};

// Runs a schema over a form. On failure, gives back field errors and what was typed (never passwords).
export function parseForm<T extends z.ZodType>(schema: T, form: FormData): { data: z.output<T>; state: null } | { data: null; state: FormState } {
  const raw = typedValues(form);
  const result = schema.safeParse(raw);
  if (result.success) return { data: result.data, state: null };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  const values = Object.fromEntries(Object.entries(raw).filter(([k]) => !/password/i.test(k)));
  return { data: null, state: { ok: false, message: "Please check the marked fields.", errors, values } };
}
