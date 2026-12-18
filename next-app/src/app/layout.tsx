import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./messages/messages.css";
import "./utility.css";
import "./landing.css";
import "./theme.css";
export const metadata: Metadata = { title: "GUHSIP — What's the sip?", description: "Your campus corner for conversations, communities and people on your wavelength.", applicationName: "GUHSIP", icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }], shortcut: "/favicon.svg", apple: "/favicon.svg" } };
export const viewport: Viewport = { themeColor: "#080b08", colorScheme: "dark" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
