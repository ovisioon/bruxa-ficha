import type { Metadata, Viewport } from "next";
import { Cinzel, Manrope, Geist_Mono } from "next/font/google";
import "./globals.css";

import { AuthProvider } from "@/lib/auth/react";
import { FichasProvider } from "@/lib/fichas/react";
import { NatureBackground } from "@/components/ui/nature-background";
import { type ReactNode } from "react";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-cinzel",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Eclipse RPG",
  description:
    "Ficha de personagem — Eclipse RPG: sistema de RPG de bruxaria, natureza e horror.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0d1612",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${cinzel.variable} ${manrope.variable} ${geistMono.variable} bg-background`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col font-sans antialiased">
        <NatureBackground />
        <AuthProvider>
          <FichasProvider>{children}</FichasProvider>
        </AuthProvider>
      </body>
    </html>
  );
}