import { useState } from "react";
import { Download } from "lucide-react";
import type { TranslationCopy } from "../i18n/translations";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  t: TranslationCopy;
  variant?: "header" | "sidebar";
}

export function PWAInstallButton({
  t,
  variant = "header",
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === "sidebar") {
      return (
        <button
          type="button"
          onClick={() => void install()}
          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-medium text-emerald-300 flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{t.installApp}</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label={t.installApp}
        title={t.installApp}
        className="min-h-[44px] min-w-[44px] md:min-h-[34px] md:min-w-0 md:px-2.5 flex items-center justify-center gap-1.5 rounded-xl md:rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      >
        <Download className="w-[18px] h-[18px] md:w-3.5 md:h-3.5 shrink-0" />
        <span className="hidden md:inline text-xs font-medium whitespace-nowrap">
          {t.installApp}
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label={t.installApp}
          title={t.installApp}
          className={
            variant === "sidebar"
              ? "w-full min-h-[42px] px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-zinc-200 flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              : "min-h-[44px] min-w-[44px] md:min-h-[34px] md:min-w-0 md:px-2.5 flex items-center justify-center gap-1.5 rounded-xl md:rounded-lg bg-[#1C1C20] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          }
        >
          <Download className="w-[18px] h-[18px] md:w-3.5 md:h-3.5 shrink-0" />
          <span className={variant === "sidebar" ? "text-xs font-medium" : "hidden md:inline text-xs font-medium whitespace-nowrap"}>
            {t.installApp}
          </span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
            aria-label={t.installIOSTitle}
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#1C1C20] border border-white/[0.1] p-5 shadow-2xl text-zinc-100">
              <h3 className="text-base font-semibold text-zinc-50">
                {t.installIOSTitle}
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-zinc-300 list-decimal pl-5 leading-relaxed">
                <li>{t.installIOSStep1}</li>
                <li>{t.installIOSStep2}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-white/[0.1] hover:bg-white/[0.15] text-sm font-medium text-zinc-100 transition-colors cursor-pointer"
              >
                {t.closeLabel}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
