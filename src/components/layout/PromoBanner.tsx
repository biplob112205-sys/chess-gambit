"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useAcademyStore } from "@/lib/store";

interface PublicSiteConfig {
  promoBannerEnabled: boolean;
  promoBannerTextEn: string;
  promoBannerTextBn: string;
  maintenanceMode: boolean;
}

export function PromoBanner() {
  const { language } = useAcademyStore();
  const [site, setSite] = useState<PublicSiteConfig | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/cms")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { site?: PublicSiteConfig } | null) => {
        if (active && data?.site) setSite(data.site);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const promoText =
    (language === "bn" ? site?.promoBannerTextBn : site?.promoBannerTextEn)?.trim() || "";
  const showPromo = Boolean(site?.promoBannerEnabled && promoText.length > 0);

  if (!site || (!showPromo && !site.maintenanceMode)) {
    return null;
  }

  return (
    <>
      {site.maintenanceMode && (
        <div className="border-b border-[#B45309]/30 bg-[#FEF3C7] px-4 py-2 text-center text-xs font-bold text-[#92400E]">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            {language === "bn"
              ? "সাইট আপডেট চলছে — কিছু কোর্স রিফ্রেশ হচ্ছে।"
              : "Site update in progress."}
          </span>
        </div>
      )}
      {showPromo && (
        <div className="bg-[#0F766E] px-4 py-2 text-center text-xs font-bold text-white">
          {promoText}
        </div>
      )}
    </>
  );
}
