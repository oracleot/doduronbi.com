import type { Metadata } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/react"
import { Toaster } from "react-hot-toast";
import "./globals.css";
import SiteShell from "./SiteShell";
import { companionPrototypeEnabled, companionPublicBetaEnabled } from "@/lib/ddt/companion.mjs";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "D'Oduronbi.com",
  description: "Damilola Oduronbi — product development, AI engineering, design and reliable software.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const companionPrototype = companionPrototypeEnabled(process.env);
  const companionPublicBeta = companionPublicBetaEnabled(process.env);
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SiteShell companionPrototype={companionPrototype} companionPublicBeta={companionPublicBeta}>{children}</SiteShell>
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
