"use client";

import Image, { type ImageProps } from "next/image";

const UNSPLASH = "https://images.unsplash.com/";

// Unsplash resizes its own pictures, so the browser asks it for the right size directly.
// Sending them through this server first is slower and can time out.
const fromUnsplash = ({ src, width, quality }: { src: string; width: number; quality?: number }) => {
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality ?? 72));
  return url.href;
};

// next/image for pictures that can be an upload, a product picture or an Unsplash photo.
export default function Photo(props: ImageProps) {
  return <Image {...props} loader={typeof props.src === "string" && props.src.startsWith(UNSPLASH) ? fromUnsplash : undefined} />;
}
