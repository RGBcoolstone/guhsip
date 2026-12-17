import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GUHSIP — What's the sip?",
  description: "The campus conversation starts here. Find your people and join the conversation.",
  applicationName: "GUHSIP",
};

export const viewport: Viewport = {
  themeColor: "#090b20",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
