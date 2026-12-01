import type { Metadata } from "next";
import {
  Hind_Siliguri,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import { DesktopSidebar } from "@/components/layout/DesktopSidebar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Navbar } from "@/components/layout/Navbar";
import { PromoBanner } from "@/components/layout/PromoBanner";
import { SiteRatingWidget } from "@/components/layout/SiteRatingWidget";
import { ToastBanner } from "@/components/layout/ToastBanner";
import { AcademyProviders } from "@/lib/store";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  weight: ["500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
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
      className={`${spaceGrotesk.variable} ${plusJakarta.variable} ${hindSiliguri.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#1D1F24] text-[#F8FAFC] antialiased">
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
