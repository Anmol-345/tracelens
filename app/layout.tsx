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

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

const FAVICON_VERSION = "2";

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
    title: "TraceLens — Soroban Transaction Inspector",
    description:
      "Inspect, decode, and debug Soroban transactions on Stellar Mainnet and Testnet.",
    type: "website",
    images: [
      {
        url: "/opengraph.png",
        width: 1254,
        height: 1254,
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
    images: ["/opengraph.png"],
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
