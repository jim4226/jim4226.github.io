import type { Metadata } from "next";
import { GeistSans as geistSans } from "geist/font/sans";
import { GeistMono as geistMono } from "geist/font/mono";
import "@fontsource/syncopate/latin-400.css";
import "@fontsource/syncopate/latin-700.css";
import "@fontsource/space-grotesk/latin-300.css";
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-600.css";
import "@fontsource/jetbrains-mono/latin-300.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "./globals.css";

const description =
  "Explore ECG age clocks and MRI and CT scans from independent cohorts. The prespecified CODE-15 test of clock disagreement and mortality was null.";

export const metadata: Metadata = {
  metadataBase: new URL("https://jim4226.github.io"),
  title: {
    default: "HumanVector Atlas — From Clocks to Coordinates",
    template: "%s · HumanVector Atlas",
  },
  description,
  applicationName: "HumanVector Atlas",
  keywords: [
    "biological age",
    "ECG",
    "medical research",
    "multimodal atlas",
    "HeartVector",
  ],
  openGraph: {
    title: "HumanVector Atlas — From clocks to coordinates",
    description,
    type: "website",
    images: [{ url: "/og.png", width: 1672, height: 941, alt: "HumanVector Atlas — real scans, named structures, visible boundaries" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "HumanVector Atlas",
    description,
    images: ["/og.png"],
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
