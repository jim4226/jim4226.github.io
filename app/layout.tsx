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
