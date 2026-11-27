import type { Metadata } from "next";
import {
  Hind_Siliguri,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import Link from "next/link";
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
  title: "Chess Gambit Academy — Visual Chess Traps & Playbooks",
  description:
    "Learn deadly chess gambits with visual arrow lessons, practice drills, live Teacher games, and PDF + PGN playbooks.",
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
      <body className="min-h-screen bg-[#F7F6F2] text-[#181715] antialiased">
        <AcademyProviders>
          <div className="flex min-h-screen flex-col overflow-x-hidden">
            <PromoBanner />
            <Navbar />
            <ToastBanner />
            <main className="flex-1 overflow-x-hidden">{children}</main>
            <SiteRatingWidget />
            <footer className="border-t border-[#E5E2DA] bg-[#181715] text-[#D6D0C4]">
              <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
                  <div className="space-y-2.5 md:col-span-5">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F766E] font-mono-code text-sm font-bold text-white">
                        ♞
                      </span>
                      <span className="font-display text-lg font-bold text-white">
                        Chess Gambit Academy
                      </span>
                    </div>
                    <p className="max-w-xs text-xs leading-relaxed text-[#B8B1A3]">
                      Visual chess playbooks, interactive drills & live Teacher matches.
                    </p>
                  </div>

                  <div className="space-y-2 md:col-span-3">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-white">
                      Academy
                    </h3>
                    <ul className="space-y-1.5 text-xs font-medium">
                      <li>
                        <Link href="/learn/stafford-gambit-thinking" className="hover:text-white">
                          Free Demo Lesson
                        </Link>
                      </li>
                      <li>
                        <Link href="/practice" className="hover:text-white">
                          Practice Drills
                        </Link>
                      </li>
                      <li>
                        <Link href="/coach" className="hover:text-white">
                          Play With Teacher
                        </Link>
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-2 md:col-span-4">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-white">
                      Playbooks & Vault
                    </h3>
                    <ul className="space-y-1.5 text-xs font-medium">
                      <li>
                        <Link href="/pdf" className="hover:text-white">
                          All PDF Playbooks
                        </Link>
                      </li>
                      <li>
                        <Link href="/library" className="hover:text-white">
                          PDF & PGN Vault
                        </Link>
                      </li>
                      <li>
                        <Link href="/dashboard" className="hover:text-white">
                          My Dashboard
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-[#8D877B] sm:flex-row sm:items-center">
                  <span>© 2026 Chess Gambit Academy.</span>
                  <span>English + বাংলা · Instant Vault</span>
                </div>
              </div>
            </footer>
          </div>
        </AcademyProviders>
      </body>
    </html>
  );
}
