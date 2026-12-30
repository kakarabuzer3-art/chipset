import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

const SITE_URL = "https://chipset-pied.vercel.app";
const TITLE = "Chipset Lithography Machine — 3D EUV Simulator, Mask Lab & Chip Code Lab";
const DESCRIPTION =
  "Run an interactive 3D EUV lithography machine step by step, draw your own mask, explore the chip layer stack, simulate defect yield, write Verilog chip code, and calculate resolution with real physics (k1·λ/NA).";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s | Chipset" },
  description: DESCRIPTION,
  keywords: [
    "EUV lithography simulator",
    "lithography machine",
    "TSMC",
    "ASML",
    "chip design",
    "Verilog",
    "mask lab",
    "semiconductor",
    "wafer",
    "photoresist",
  ],
  authors: [{ name: "Acyofficial" }],
  creator: "Acyofficial",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: TITLE,
    description: DESCRIPTION,
    siteName: "Chipset",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Chipset Lithography Machine",
  url: SITE_URL,
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  description: DESCRIPTION,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
