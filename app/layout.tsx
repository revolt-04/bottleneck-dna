import type { Metadata } from "next";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://bottleneck-dna.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BOTTLENECK DNA — Structural Workflow Diagnostics for Agencies",
    template: "%s | BOTTLENECK DNA",
  },
  description:
    "Deterministic workflow bottleneck detection for small creative and marketing agencies (5–50 people). Uncover hidden approval queues and dependency hubs with transparent formulas and zero employee blame.",
  keywords: [
    "agency workflow diagnostics",
    "creative agency bottlenecks",
    "approval queue analysis",
    "project dependency management",
    "blameless operations analytics",
  ],
  openGraph: {
    type: "website",
    siteName: "BOTTLENECK DNA",
    title: "BOTTLENECK DNA — Structural Workflow Diagnostics for Agencies",
    description:
      "Find hidden approval queues and cross-project dependency hubs using clear, deterministic rules and visible formulas—never AI guessing or employee blame.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "BOTTLENECK DNA — Structural Workflow Diagnostics",
    description:
      "Deterministic bottleneck detection with visible formulas for 5–50 person creative & marketing agencies.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
