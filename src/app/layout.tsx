import type { Metadata, Viewport } from "next";
import { Anek_Latin, Tiro_Devanagari_Hindi } from "next/font/google";
import { siteUrl } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import "./globals.css";

// Tiro is drawn for Latin and Devanagari together, so "Neelam" and its Hindi name share one voice.
const tiro = Tiro_Devanagari_Hindi({ weight: "400", style: ["normal", "italic"], subsets: ["latin", "devanagari"], variable: "--font-tiro", display: "swap" });
const anek = Anek_Latin({ subsets: ["latin"], variable: "--font-anek", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const description = "Natural gemstones and fine jewellery in gold, silver and platinum tones. Weight, treatment and certificate details on every listing.";
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${s.brandName} | Gemstones and fine jewellery`, template: `%s | ${s.brandName}` },
    description,
    openGraph: { siteName: s.brandName, type: "website", locale: "en_IN", description },
  };
}

export const viewport: Viewport = { themeColor: "#0e1b3d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${tiro.variable} ${anek.variable}`}>
      <body>{children}</body>
    </html>
  );
}
