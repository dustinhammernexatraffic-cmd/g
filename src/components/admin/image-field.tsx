import Image from "@/components/photo";
import { UploadField } from "../upload-field";

// One picture: shows the current one and takes a new one.
export function ImageField({ current, label = "Picture", hint = "JPG, PNG or WebP, up to 10 MB." }: { current?: string | null; label?: string; hint?: string }) {
  return (
    <div className="grid gap-3">
      {current && <span className="cut relative block aspect-video w-full max-w-72 overflow-hidden bg-ivory-200"><Image src={current} alt="The current picture" fill sizes="18rem" className="object-cover" /></span>}
      <UploadField name="image" label={current ? `Replace the ${label.toLowerCase()}` : label} accept="image/jpeg,image/png,image/webp" hint={hint} multiple={false} />
    </div>
  );
}
