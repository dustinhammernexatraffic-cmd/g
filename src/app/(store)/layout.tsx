import { SavedProvider } from "@/components/card-actions";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Toaster } from "@/components/ui/toast";
import { WhatsApp } from "@/components/whatsapp";
import { getWishlistIds } from "@/lib/cart";
import { getSettings } from "@/lib/settings";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [s, saved] = await Promise.all([getSettings(), getWishlistIds()]);
  return (
    <SavedProvider ids={[...saved]}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1} className="min-h-[60dvh] outline-none">{children}</main>
      <Footer />
      <WhatsApp number={s.whatsapp} brand={s.brandName} />
      <Toaster />
    </SavedProvider>
  );
}
