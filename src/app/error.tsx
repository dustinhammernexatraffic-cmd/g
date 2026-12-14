"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="wrap grid min-h-[60dvh] content-center justify-items-center py-20 text-center">
      <h1 className="h1">Something went wrong</h1>
      <p className="mt-3 max-w-md text-soft">The page did not load. Your bag and orders are safe. Please try again.</p>
      <p className="mt-8 flex flex-wrap justify-center gap-3"><button type="button" onClick={reset} className="btn btn-primary">Try again</button><a href="/" className="btn btn-line">Go to the homepage</a></p>
    </div>
  );
}
