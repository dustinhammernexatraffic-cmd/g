"use client";

import Script from "next/script";
import { useEffect, useRef, useState, useTransition } from "react";
import { confirmRazorpay, confirmTestPayment } from "@/app/actions/checkout";
import { WarningCircleIcon } from "../ui/icons";

type Success = { razorpay_payment_id: string; razorpay_signature: string };
type Gateway = { open: () => void; on: (event: string, cb: (r: { error: { description?: string } }) => void) => void };
declare global {
  interface Window { Razorpay?: new (o: Record<string, unknown>) => Gateway }
}

type Props = { token: string; amount: string; razorpay: { key: string; orderId: string; amount: number; brand: string; number: string; name: string; email: string; phone: string } | null };

export function PayPanel({ token, amount, razorpay }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [pending, start] = useTransition();
  const opened = useRef(false);

  const open = () => {
    if (!razorpay || !window.Razorpay) return setError("The payment window could not load. Check your connection and try again.");
    setError(null);
    const gateway = new window.Razorpay({
      key: razorpay.key, order_id: razorpay.orderId, amount: razorpay.amount, currency: "INR", name: razorpay.brand, description: `Order ${razorpay.number}`,
      prefill: { name: razorpay.name, email: razorpay.email, contact: razorpay.phone }, theme: { color: "#0e1b3d" },
      handler: (r: Success) => start(async () => { const x = await confirmRazorpay(token, r.razorpay_payment_id, r.razorpay_signature); if (x) setError(x.message); }),
      modal: { ondismiss: () => setError("You closed the payment window. Your order is held for 45 minutes.") },
    });
    gateway.on("payment.failed", (r) => setError(r.error.description || "The payment did not go through. No money was taken."));
    gateway.open();
  };

  useEffect(() => {
    if (ready && !opened.current) { opened.current = true; open(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  return (
    <div className="grid gap-5">
      {error && <p role="alert" className="cut-sm flex items-start gap-2.5 bg-danger-50 px-4 py-3 text-danger"><WarningCircleIcon size={22} className="mt-0.5 shrink-0" /> {error}</p>}
      {razorpay ? (
        <>
          <Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={() => setReady(true)} onError={() => setError("The payment window could not load. Check your connection and try again.")} />
          <button type="button" onClick={open} disabled={pending || !ready} className="btn btn-primary min-h-14">{pending ? "Confirming your payment" : `Pay ${amount}`}</button>
        </>
      ) : (
        <div className="cut border border-dashed border-champagne-600 bg-champagne-50 p-6">
          <h2 className="h3">Test payment</h2>
          <p className="mt-2 text-soft">No money moves here. Once Razorpay keys are added, customers see UPI, cards and net banking at this step.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" disabled={pending} onClick={() => start(async () => { const x = await confirmTestPayment(token); if (x) setError(x.message); })} className="btn btn-primary">{pending ? "Please wait" : `Approve ${amount}`}</button>
            <button type="button" disabled={pending} onClick={() => setError("The test payment was declined. You can try again.")} className="btn btn-line">Decline</button>
          </div>
        </div>
      )}
    </div>
  );
}
