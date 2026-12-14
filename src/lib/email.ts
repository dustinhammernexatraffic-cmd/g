import "server-only";
import nodemailer from "nodemailer";
import { siteUrl } from "./auth";
import { db } from "./db";
import { formatDate, label, money } from "./format";
import { emails, type Order, type OrderItem } from "./schema";
import { getSettings } from "./settings";

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const emailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);

// Sends through SMTP when configured. Every message is also kept in Admin > Emails,
// so nothing is lost while SMTP is not set up. Never throws: an email must not break an order.
export async function sendEmail(to: string, subject: string, html: string) {
  let status: "sent" | "logged" | "failed" = "logged";
  let error: string | null = null;
  if (emailConfigured()) {
    try {
      const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_PORT === "465",
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
      });
      await transport.sendMail({ from: process.env.SMTP_FROM, to, subject, html });
      status = "sent";
    } catch (e) {
      status = "failed";
      error = e instanceof Error ? e.message : String(e);
      console.error("Email failed:", error);
    }
  }
  try {
    await db.insert(emails).values({ to, subject, html, status, error });
  } catch (e) {
    console.error("Could not log email:", e);
  }
}

export async function layout(title: string, body: string, cta?: { label: string; href: string }) {
  const s = await getSettings();
  return `<!doctype html><html><body style="margin:0;background:#f7f5ef;font-family:Helvetica,Arial,sans-serif;color:#0e1b3d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff">
<tr><td style="background:#0e1b3d;padding:24px 32px;color:#ffffff;font-family:Georgia,serif;font-size:24px">${esc(s.brandName)}</td></tr>
<tr><td style="padding:32px"><h1 style="margin:0 0 16px;font-family:Georgia,serif;font-weight:400;font-size:26px;line-height:1.25">${esc(title)}</h1>
<div style="font-size:15px;line-height:1.6">${body}</div>
${cta ? `<p style="margin:28px 0 0"><a href="${esc(cta.href)}" style="display:inline-block;background:#0e1b3d;color:#ffffff;text-decoration:none;padding:14px 24px;font-size:15px">${esc(cta.label)}</a></p>` : ""}
</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid #e7e2d4;font-size:13px;color:#4c5672">${esc(s.brandName)}${s.email ? ` | ${esc(s.email)}` : ""}${s.phone ? ` | ${esc(s.phone)}` : ""}</td></tr>
</table></td></tr></table></body></html>`;
}

export const orderLink = (o: Pick<Order, "number" | "accessToken">) => `${siteUrl()}/order/${o.number}?key=${o.accessToken}`;

export async function sendOrderConfirmation(order: Order, items: OrderItem[]) {
  const rows = items
    .map((i) => {
      const variant = Object.entries(i.variant).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(", ");
      return `<tr><td style="padding:10px 0;border-bottom:1px solid #e7e2d4">${esc(i.name)}${variant ? `<br><span style="color:#4c5672;font-size:13px">${variant}</span>` : ""}<br><span style="color:#4c5672;font-size:13px">Qty ${i.quantity}</span></td><td align="right" style="padding:10px 0;border-bottom:1px solid #e7e2d4;white-space:nowrap;vertical-align:top">${money(i.unitPrice * i.quantity)}</td></tr>`;
    })
    .join("");
  const line = (k: string, v: string, strong = false) => `<tr><td style="padding:4px 0;${strong ? "font-weight:bold" : "color:#4c5672"}">${k}</td><td align="right" style="padding:4px 0;${strong ? "font-weight:bold" : ""}">${v}</td></tr>`;
  const a = order.address;
  const body = `<p style="margin:0 0 20px">Thank you, ${esc(a.name)}. We have your order <strong>${order.number}</strong>, placed on ${formatDate(order.createdAt)}. We will email you again when it ships.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px">${rows}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;margin-top:12px">
${line("Subtotal", money(order.subtotal))}${order.discount ? line(`Discount${order.couponCode ? ` (${esc(order.couponCode)})` : ""}`, `-${money(order.discount)}`) : ""}${line("Insured shipping", order.shipping ? money(order.shipping) : "Free")}${order.codFee ? line("Cash on delivery fee", money(order.codFee)) : ""}${line("Total, including GST", money(order.total), true)}${line("Payment", `${label(order.paymentMethod)}, ${label(order.paymentStatus).toLowerCase()}`)}</table>
<p style="margin:20px 0 0"><strong>Delivering to</strong><br>${[a.name, a.line1, a.line2, `${a.city}, ${a.state} ${a.pincode}`, a.phone].filter(Boolean).map(esc).join("<br>")}</p>`;
  await sendEmail(order.email, `Order ${order.number} received`, await layout("We have your order", body, { label: "View your order", href: orderLink(order) }));
}

export async function sendOrderUpdate(order: Order, message: string) {
  const track = order.trackingNumber
    ? `<p>Courier: ${esc(order.courier || "Our courier partner")}<br>Tracking number: <strong>${esc(order.trackingNumber)}</strong></p>`
    : "";
  await sendEmail(
    order.email,
    `Order ${order.number}: ${label(order.status).toLowerCase()}`,
    await layout(label(order.status), `<p>${esc(message)}</p>${track}`, { label: "Track your order", href: orderLink(order) }),
  );
}

export const simpleEmail = async (to: string, subject: string, title: string, paragraphs: string[], cta?: { label: string; href: string }) =>
  sendEmail(to, subject, await layout(title, paragraphs.map((p) => `<p style="margin:0 0 14px">${esc(p)}</p>`).join(""), cta));
