import type { Metadata } from "next";
import {
  Hind_Siliguri,
  Inter,
  JetBrains_Mono,
  Montserrat,
} from "next/font/google";
import { DesktopSidebar } from "@/components/layout/DesktopSidebar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Navbar } from "@/components/layout/Navbar";
import { PromoBanner } from "@/components/layout/PromoBanner";
import { SiteRatingWidget } from "@/components/layout/SiteRatingWidget";
import { ToastBanner } from "@/components/layout/ToastBanner";
import { AcademyProviders } from "@/lib/store";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  weight: ["600", "700", "800", "900"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  variable: "--font-siliguri",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "Chess Gambit — Visual Chess PDFs & Strategy Guides",
  description:
    "Instant ₹49 move-by-move chess gambit PDFs, opening blueprints, and free tactical resources.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${montserrat.variable} ${inter.variable} ${hindSiliguri.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#302E2B] text-[#FFFFFF] antialiased">
        <AcademyProviders>
          <div className="flex min-h-screen">
            <DesktopSidebar />
            <div className="flex min-h-screen min-w-0 flex-1 flex-col">
              <PromoBanner />
              <Navbar />
              <ToastBanner />
              <main className="flex-1 pb-20 md:pb-10">
                {children}
              </main>
              <MobileBottomNav />
              <SiteRatingWidget />
            </div>
          </div>
        </AcademyProviders>
      </body>
    </html>
  );
}
