import type { Metadata } from "next";
import { DM_Sans, Fraunces, Noto_Nastaliq_Urdu } from "next/font/google";
import { getI18n } from "@/lib/locale";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

const notoNastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-nastaliq",
});

export const metadata: Metadata = {
  title: "Qarz Follow — Urdu AI Borrower Calling",
  description: "Manage borrowers and make polite Urdu AI follow-up calls with Uplift AI.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { locale, dir } = await getI18n();

  return (
    <html lang={locale} dir={dir}>
      <body
        className={`${dmSans.variable} ${fraunces.variable} ${notoNastaliq.variable} font-sans antialiased`}
        dir={dir}
      >
        {children}
      </body>
    </html>
  );
}
