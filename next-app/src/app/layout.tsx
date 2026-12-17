import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./theme.css";
import "./messages/messages.css";
import "./utility.css";
export const metadata: Metadata = { title: "GUHSIP — What's the sip?", description: "Your campus corner for conversations, communities and people on your wavelength.", applicationName: "GUHSIP" };
export const viewport: Viewport = { themeColor: "#050505", colorScheme: "dark" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
