import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import {
  Noto_Sans_Malayalam,
  Noto_Sans_Tamil,
  Noto_Sans_Kannada,
  Noto_Sans_Devanagari,
} from "next/font/google";

const notoMalayalam = Noto_Sans_Malayalam({
  subsets: ["malayalam"],
  weight: ["400", "700"],
  variable: "--font-ml",
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "700"],
  variable: "--font-ta",
  display: "swap",
});

const notoKannada = Noto_Sans_Kannada({
  subsets: ["kannada"],
  weight: ["400", "700"],
  variable: "--font-kn",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "700"],
  variable: "--font-dev",
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Story Zine — Interactive Mini-Comics",
  description: "Create branching choose-your-own-ending story zines.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
   <html
  lang="en"
  className={`${notoMalayalam.variable} ${notoTamil.variable} ${notoKannada.variable} ${notoDevanagari.variable}`}
>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
