import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = {
  metadataBase: undefined,
  title: {
    default: "Margin — writing worth slowing down for",
    template: "%s — Margin",
  },
  description:
    "A small journal about attention, craft, and the ideas we return to. Long-form essays, kept deliberately quiet.",
  applicationName: "Margin",
  openGraph: {
    title: "Margin",
    description:
      "A small journal about attention, craft, and the ideas we return to.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f1e6",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="grid min-h-dvh grid-rows-[auto_1fr_auto]">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-paper-raised"
        >
          Skip to content
        </a>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
