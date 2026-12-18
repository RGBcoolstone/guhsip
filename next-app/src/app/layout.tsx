import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./messages/messages.css";
import "./utility.css";
import "./landing.css";
import "./theme.css";

export const metadata: Metadata = {
  title: "GUHSIP — What's the sip?",
  description: "Your campus corner for conversations, communities and people on your wavelength.",
  applicationName: "GUHSIP",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" }
    ],
    shortcut: "/icon-192.png",
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }]
  }
};

export const viewport: Viewport = { themeColor: "#080b08", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
