import { notFound } from "next/navigation";

// Any address that no other page answers shows the "not found" page inside the normal shop frame.
export default function CatchAll(): never {
  notFound();
}
