import Image from "@/components/photo";
import { PHOTO } from "@/lib/photos";

// Sign-in pages share one frame: the form on the left, a photo on the right.
export function AuthFrame({ title, text, children }: { title: string; text?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="wrap grid items-stretch gap-12 py-10 md:py-16 lg:grid-cols-2 lg:gap-24">
      <div className="mx-auto w-full max-w-md py-2 lg:py-12">
        <h1 className="h1">{title}</h1>
        {text && <p className="mt-3 text-soft">{text}</p>}
        <div className="mt-8">{children}</div>
      </div>
      <div className="cut-lg relative hidden min-h-[36rem] overflow-hidden bg-navy lg:block">
        <Image src={PHOTO.emeraldSatin} alt="" fill sizes="50vw" className="object-cover" />
      </div>
    </div>
  );
}
