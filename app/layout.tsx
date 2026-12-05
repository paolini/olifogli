import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import SessionProviderWrapper from "./components/SessionProviderWrapper"
import { ConfigProvider } from "./components/ConfigProvider"
import { DEFAULT_OLIMANAGER_OLYMPIAD } from "./lib/olimanagerOlympiad"

export const dynamic = "force-dynamic";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "olifogli",
  description: "description not provided",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const serverName = process.env["SERVER_NAME"]  || "Olifogli";
  const serverBackgroundColor = process.env["SERVER_BACKGROUND_COLOR"];
  const appInstance = process.env["APP_INSTANCE"];
  const olimanagerOlympiad = process.env["OLIMANAGER_OLYMPIAD"]?.trim() || DEFAULT_OLIMANAGER_OLYMPIAD;

  return (
    <html lang="it">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        style={serverBackgroundColor ? { '--server-background': serverBackgroundColor } as React.CSSProperties : undefined}
      >
          <ConfigProvider serverName={serverName} appInstance={appInstance} olimanagerUrl={process.env.OLIMANAGER_URL} olimanagerOlympiad={olimanagerOlympiad}>
            <SessionProviderWrapper>
              {children}
            </SessionProviderWrapper>
          </ConfigProvider>
      </body>
    </html>
  );
}
