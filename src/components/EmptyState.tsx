import { ArrowUpRight } from "lucide-react";
import type { UILanguage } from "../types/chat";
import type { TranslationCopy } from "../i18n/translations";
import { KathuLogo } from "./KathuLogo";

interface EmptyStateProps {
  uiLang: UILanguage;
  t: TranslationCopy;
  onChangeUILang: (lang: UILanguage) => void;
  onSelectPrompt: (prompt: string) => void;
}

export function EmptyState({
  uiLang,
  t,
  onChangeUILang,
  onSelectPrompt,
}: EmptyStateProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-2xl mx-auto flex flex-col items-center text-center">
        <KathuLogo size={52} className="mb-5" />

        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50 text-balance mb-2.5">
          {t.welcomeTitle}
        </h1>
        <p className="text-sm sm:text-[15px] text-zinc-400 max-w-md leading-relaxed mb-6">
          {t.welcomeSubtitle}
        </p>

        {/* Quick Language Selector for Beginners */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#1C1C20] border border-white/[0.08] mb-8"
          role="group"
          aria-label={t.appLanguage}
        >
          <button
            type="button"
            onClick={() => onChangeUILang("en")}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              uiLang === "en"
                ? "bg-white/[0.12] text-zinc-50 shadow-xs"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onChangeUILang("ml")}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              uiLang === "ml"
                ? "bg-white/[0.12] text-zinc-50 shadow-xs"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            മലയാളം
          </button>
        </div>

        {/* Starter Prompts */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-left">
          {t.starterPrompts.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPrompt(item.prompt)}
              className="group min-h-[64px] p-3.5 sm:p-4 rounded-2xl bg-[#1B1B1F] hover:bg-[#222227] border border-white/[0.07] hover:border-white/[0.14] transition-colors flex flex-col justify-between gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="text-sm font-medium text-zinc-100">
                  {item.title}
                </span>
                <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-emerald-400 transition-colors shrink-0" />
              </div>
              <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                {item.prompt}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
