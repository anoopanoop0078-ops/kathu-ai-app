import { useEffect, useRef } from "react";
import { ArrowUp, Square, Mic, MicOff, AlertCircle, X } from "lucide-react";
import type { ReplyLanguage, UILanguage } from "../types/chat";
import type { TranslationCopy } from "../i18n/translations";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";

interface ChatComposerProps {
  value: string;
  isGenerating: boolean;
  uiLang: UILanguage;
  replyLanguage: ReplyLanguage;
  t: TranslationCopy;
  onChange: (value: string) => void;
  onChangeReplyLanguage: (lang: ReplyLanguage) => void;
  onSend: () => void;
  onStop: () => void;
  onStartVoiceInput?: () => void;
}

export function ChatComposer({
  value,
  isGenerating,
  uiLang,
  replyLanguage,
  t,
  onChange,
  onChangeReplyLanguage,
  onSend,
  onStop,
  onStartVoiceInput,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const {
    isListening,
    micError,
    voiceLang,
    toggleListening,
    stopListening,
    switchVoiceLang,
    clearMicError,
  } = useSpeechRecognition({
    value,
    uiLang,
    replyLanguage,
    t,
    onChangeText: onChange,
    onFinished: () => {
      textareaRef.current?.focus();
    },
  });

  const handleMicClick = () => {
    if (!isListening) {
      onStartVoiceInput?.();
    }
    toggleListening();
  };

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.min(el.scrollHeight, 160);
    el.style.height = `${Math.max(nextHeight, 44)}px`;
  }, [value]);

  const handleSendClick = () => {
    if (isListening) {
      stopListening();
    }
    clearMicError();
    onSend();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    const isFinePointer =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: fine)").matches;

    if (isFinePointer && e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating && value.trim().length > 0) {
        handleSendClick();
      }
    }
  };

  const canSend = value.trim().length > 0 && !isGenerating;

  return (
    <div className="shrink-0 bg-gradient-to-t from-[#141416] via-[#141416] to-transparent pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] px-3 sm:px-6">
      <div className="max-w-3xl mx-auto">
        {/* Friendly Microphone Notice (shown only when mic access is unavailable or errored) */}
        {micError && (
          <div
            role="status"
            className="mb-2 flex items-start justify-between gap-2.5 rounded-xl bg-amber-950/35 border border-amber-500/30 px-3.5 py-2.5 text-xs text-amber-100"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{micError}</span>
            </div>
            <button
              type="button"
              onClick={clearMicError}
              aria-label={t.dismissErrorAria}
              className="min-h-[28px] min-w-[28px] -mr-1 -mt-0.5 flex items-center justify-center rounded-lg text-amber-300/80 hover:text-amber-100 hover:bg-white/[0.08] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div
          className={`rounded-2xl bg-[#202024] border shadow-lg shadow-black/25 transition-colors ${
            isListening
              ? "border-emerald-400/60 ring-1 ring-emerald-500/25"
              : "border-white/[0.1] focus-within:border-emerald-500/45 focus-within:ring-1 focus-within:ring-emerald-500/20"
          }`}
        >
          {/* Active Voice Input Status & Quick Speech Language Switcher */}
          {isListening && (
            <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-1 border-b border-white/[0.06] text-xs">
              <div className="flex items-center gap-2 text-emerald-300 font-medium">
                <Mic className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {t.listeningLabel} ·{" "}
                  {voiceLang === "ml-IN" ? t.voiceLangMl : t.voiceLangEn}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  switchVoiceLang(voiceLang === "ml-IN" ? "en-US" : "ml-IN")
                }
                className="px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {voiceLang === "ml-IN" ? t.switchVoiceToEn : t.switchVoiceToMl}
              </button>
            </div>
          )}

          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => {
              if (micError) clearMicError();
              onChange(e.target.value);
            }}
            onKeyDown={handleKeyDown}
            placeholder={t.inputPlaceholder}
            aria-label={t.inputPlaceholder}
            className="w-full resize-none bg-transparent px-4 pt-3.5 pb-1.5 text-[16px] sm:text-[15px] leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:outline-none max-h-[160px] overflow-y-auto"
          />

          <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5 pt-1">
            {/* Beginner-friendly Reply Language Switcher */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#161619] border border-white/[0.06]"
              role="group"
              aria-label={t.replyLanguage}
            >
              {(
                [
                  { id: "auto", label: t.replyAuto },
                  { id: "en", label: t.replyEn },
                  { id: "ml", label: t.replyMl },
                ] as const
              ).map((option) => {
                const active = replyLanguage === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onChangeReplyLanguage(option.id)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      active
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "text-zinc-400 hover:text-zinc-200 border border-transparent"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {/* Right Action Group: Microphone + Send/Stop */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleMicClick}
                disabled={isGenerating}
                aria-label={isListening ? t.micStopAria : t.micStartAria}
                title={isListening ? t.micStopAria : t.micStartAria}
                aria-pressed={isListening}
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  isGenerating
                    ? "text-zinc-600 cursor-not-allowed"
                    : isListening
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 hover:bg-emerald-500/30 active:scale-95 cursor-pointer"
                      : "text-zinc-300 hover:text-white hover:bg-white/[0.08] active:scale-95 cursor-pointer"
                }`}
              >
                {isListening ? (
                  <MicOff className="w-[19px] h-[19px]" />
                ) : (
                  <Mic className="w-[19px] h-[19px]" />
                )}
              </button>

              {isGenerating ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label={t.stopAria}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-zinc-100 text-zinc-950 hover:bg-white active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSendClick}
                  disabled={!canSend}
                  aria-label={t.sendAria}
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    canSend
                      ? "bg-zinc-100 text-zinc-950 hover:bg-white active:scale-95 cursor-pointer shadow-sm"
                      : "bg-white/[0.08] text-zinc-500 cursor-not-allowed"
                  }`}
                >
                  <ArrowUp className="w-5 h-5 stroke-[2.25]" />
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="mt-2 text-center text-[11px] text-zinc-500 px-2">
          {t.disclaimer}
        </p>
      </div>
    </div>
  );
}
