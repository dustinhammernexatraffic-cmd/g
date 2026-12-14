"use client";

import { useState } from "react";
import { submitReview } from "@/app/actions/forms";
import { ActionForm, Field, FieldError, Honeypot, Submit } from "../ui/form";
import { StarIcon } from "../ui/icons";

export function ReviewForm({ productId, name }: { productId: number; name?: string }) {
  const [n, setN] = useState(0);
  return (
    <details className="group mt-8">
      <summary className="btn btn-line list-none group-open:hidden">Write a review</summary>
      <ActionForm action={submitReview} done className="cut grid gap-5 bg-ivory p-6 md:p-8">
        <h3 className="h3">Your review</h3>
        <input type="hidden" name="productId" value={productId} />
        <fieldset>
          <legend className="label">Rating</legend>
          <div className="mt-1 -ml-1 flex">
            {[1, 2, 3, 4, 5].map((v) => (
              <label key={v} className="grid size-11 place-items-center text-champagne-600 has-focus-visible:outline-2 has-focus-visible:outline-navy-500">
                <input type="radio" name="rating" value={v} checked={n === v} onChange={() => setN(v)} className="sr-only" aria-label={`${v} out of 5`} />
                <StarIcon size={30} weight={v <= n ? "fill" : "light"} />
              </label>
            ))}
          </div>
          <FieldError name="rating" />
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="name" label="Name shown with the review" defaultValue={name} autoComplete="name" />
          <Field name="city" label="City" optional autoComplete="address-level2" />
        </div>
        <Field name="title" label="Title" />
        <Field name="body" label="Review" as="textarea" hint="We check every review before it appears. We do not remove fair criticism." />
        <Honeypot />
        <Submit className="btn btn-primary justify-self-start">Send review</Submit>
      </ActionForm>
    </details>
  );
}
