import type { Metadata, Viewport } from "next";
import "./globals.css";
import LoadingBar from "@/app/loading-bar";

export const metadata: Metadata = {
  title: { default: "Cabillora — Invoice today. Get paid sooner.", template: "%s · Cabillora" },
  description: "Simple GST and non-GST invoicing, client tracking and payment follow-ups for India's small businesses.",
  applicationName: "Cabillora",
};

export const viewport: Viewport = { themeColor: "#f6f8f6", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><LoadingBar/>{children}</body></html>;
}
