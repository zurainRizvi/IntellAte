import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import { AskLauncher } from "@/components/ask/ask-launcher";
import { WhatsAppFab } from "@/components/store/whatsapp-fab";
import { AttributionCapture } from "@/components/tracking/attribution-capture";
import { MetaPixel } from "@/components/tracking/meta-pixel";
import { getProfile } from "@/content";
import { bootScript } from "@/lib/boot-script";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const sans = Geist({ variable: "--font-sans-face", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-serif-face", subsets: ["latin"], weight: "400" });

const profile = getProfile();

export const metadata: Metadata = {
  title: `${profile.brand} · ${profile.tagline}`,
  description: `${profile.headline}. ${profile.supporting}`,
  metadataBase: new URL(SITE_URL),
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: profile.brand,
    title: `${profile.brand} · ${profile.tagline}`,
    description: `${profile.headline}. ${profile.supporting}`,
    url: "/",
  },
  twitter: { card: "summary_large_image" },
};

const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: profile.brand,
  url: SITE_URL,
  logo: `${SITE_URL}/brand/intellate-profile.png`,
  sameAs: Object.values(profile.social).filter(Boolean),
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
    { media: "(prefers-color-scheme: light)", color: "#f6f0e6" },
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <WhatsAppFab />
        <AskLauncher />
        <AttributionCapture />
        <MetaPixel />
      </body>
    </html>
  );
}
