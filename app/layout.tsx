import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

function resolveSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    process.env.RAILWAY_PUBLIC_DOMAIN,
    process.env.RENDER_EXTERNAL_URL,
    process.env.URL,
  ];
  for (const raw of candidates) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    return trimmed.startsWith("http://") || trimmed.startsWith("https://")
      ? trimmed
      : `https://${trimmed}`;
  }
  return "http://localhost:3000";
}

const siteUrl = resolveSiteUrl();
const FAVICON_VERSION = "2";
const OG_IMAGE_PATH = "/opengraph.png?v=2";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "TraceLens — Soroban Transaction Inspector",
  description:
    "Read-only browser-based Soroban transaction inspection and evidence-grounded debugging tool for Stellar Mainnet and Testnet.",
  icons: {
    icon: [
      {
        url: `/icon.png?v=${FAVICON_VERSION}`,
        type: "image/png",
        sizes: "192x192",
      },
      { url: `/favicon.ico?v=${FAVICON_VERSION}`, sizes: "any" },
    ],
    shortcut: [{ url: `/favicon.ico?v=${FAVICON_VERSION}` }],
    apple: [
      {
        url: `/apple-icon.png?v=${FAVICON_VERSION}`,
        type: "image/png",
        sizes: "180x180",
      },
    ],
  },
  openGraph: {
    url: "/",
    siteName: "TraceLens",
    title: "TraceLens — Soroban Transaction Inspector",
    description:
      "Inspect, decode, and debug Soroban transactions on Stellar Mainnet and Testnet.",
    type: "website",
    images: [
      {
        url: OG_IMAGE_PATH,
        ...(siteUrl.startsWith("https://")
          ? { secureUrl: `${siteUrl.replace(/\/$/, "")}${OG_IMAGE_PATH}` }
          : {}),
        width: 1200,
        height: 630,
        alt: "TraceLens — Inspect. Decode. Understand.",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "TraceLens — Soroban Transaction Inspector",
    description:
      "Inspect, decode, and debug Soroban transactions on Stellar Mainnet and Testnet.",
    images: [OG_IMAGE_PATH],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-surface text-on-surface font-body antialiased selection:bg-primary-container selection:text-on-primary-container">
        {children}
      </body>
    </html>
  );
}
