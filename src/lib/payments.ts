import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const key = () => process.env.RAZORPAY_KEY_ID || "";
const secret = () => process.env.RAZORPAY_KEY_SECRET || "";

export const razorpayEnabled = () => Boolean(key() && secret());
export const razorpayKeyId = key;

// A pretend gateway for trying the checkout before you have Razorpay keys.
// It only turns on when TEST_PAYMENTS=true and no live gateway is set up.
export const testPaymentsEnabled = () => !razorpayEnabled() && process.env.TEST_PAYMENTS === "true";
export const onlineMethod = () => (razorpayEnabled() ? ("razorpay" as const) : testPaymentsEnabled() ? ("test" as const) : null);

async function call<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Basic ${Buffer.from(`${key()}:${secret()}`).toString("base64")}` },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.description || `Razorpay returned ${res.status}`);
  return json as T;
}

export const createGatewayOrder = (amount: number, receipt: string) =>
  call<{ id: string }>("/orders", { amount, currency: "INR", receipt, notes: { order: receipt } });

export const refundPayment = (paymentId: string, amount: number) => call<{ id: string }>(`/payments/${paymentId}/refund`, { amount });

function matches(payload: string, signature: string, withSecret: string) {
  const expected = createHmac("sha256", withSecret).update(payload).digest();
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export const verifyCheckout = (orderId: string, paymentId: string, signature: string) => matches(`${orderId}|${paymentId}`, signature, secret());

export const verifyWebhook = (rawBody: string, signature: string) => {
  const s = process.env.RAZORPAY_WEBHOOK_SECRET;
  return Boolean(s) && matches(rawBody, signature, s!);
};
