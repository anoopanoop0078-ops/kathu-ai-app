import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Check, RotateCcw, AlertCircle, Volume2, Square } from "lucide-react";
import type { ChatMessage } from "../types/chat";
import type { TranslationCopy } from "../i18n/translations";
import { KathuLogo } from "./KathuLogo";

interface MessageBubbleProps {
  message: ChatMessage;
  isStreaming: boolean;
  isLastAssistant: boolean;
  isSpeaking?: boolean;
  t: TranslationCopy;
  onRetry?: () => void;
  onToggleSpeak?: (message: ChatMessage) => void;
}

function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(ts));
  } catch {
    return "";
  }
}

function CodeBlock({
  className,
  children,
  t,
}: {
  className?: string;
  children: React.ReactNode;
  t: TranslationCopy;
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const match = /language-(\w+)/.exec(className || "");
  const language = match ? match[1] : "code";
  const codeText = String(children).replace(/\n$/, "");

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-white/[0.08] bg-[#111113]">
      <div className="flex items-center justify-between px-3.5 py-2 bg-white/[0.03] border-b border-white/[0.06] text-xs text-zinc-400">
        <span className="font-mono">{language}</span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-zinc-300 hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
        >
          {copiedCode ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t.copied}</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>{t.copy}</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-[13px] leading-relaxed text-zinc-200">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

export function MessageBubble({
  message,
  isStreaming,
  isLastAssistant,
  isSpeaking = false,
  t,
  onRetry,
  onToggleSpeak,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const handleCopyMessage = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  if (isUser) {
    return (
      <div className="flex flex-col items-end">
        <div className="max-w-[88%] sm:max-w-[76%] rounded-2xl rounded-br-sm bg-[#26262C] border border-white/[0.08] px-4 py-3 text-[15px] leading-[1.65] text-zinc-100 whitespace-pre-wrap break-words shadow-xs">
          {message.content}
        </div>
        <span className="mt-1.5 px-1 text-[11px] text-zinc-500 tabular-nums">
          {formatTime(message.createdAt)}
        </span>
      </div>
    );
  }

  const showSpeakerButton = !isStreaming && !message.isError && Boolean(message.content) && Boolean(onToggleSpeak);

  return (
    <div className="flex items-start gap-2.5 sm:gap-3.5">
      <KathuLogo size={32} className="mt-0.5" />

      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-2">
          <div
            className={`min-w-0 max-w-[calc(100%-48px)] sm:max-w-[82%] rounded-2xl rounded-tl-sm px-4 py-3.5 border ${
              message.isError
                ? "bg-rose-950/25 border-rose-500/30 text-rose-100"
                : isSpeaking
                  ? "bg-[#1B1B1F] border-emerald-500/35 text-zinc-100"
                  : "bg-[#1B1B1F] border-white/[0.07] text-zinc-100"
            }`}
          >
            {message.isError ? (
              <div className="flex items-start gap-2.5 text-sm leading-relaxed">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{message.content}</span>
              </div>
            ) : isStreaming && !message.content ? (
              <div className="flex items-center gap-1.5 py-1.5" aria-label="KATHU AI is typing">
                <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.24s]" />
                <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.12s]" />
                <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce" />
              </div>
            ) : (
              <div className="kathu-prose">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ className, children, ...props }) {
                      const isInline = !className && !String(children).includes("\n");
                      if (isInline) {
                        return (
                          <code
                            className="px-1.5 py-0.5 rounded-md bg-white/[0.08] text-emerald-300 text-[0.85em]"
                            {...props}
                          >
                            {children}
                          </code>
                        );
                      }
                      return <CodeBlock className={className} t={t}>{children}</CodeBlock>;
                    },
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              </div>
            )}
          </div>

          {/* Speaker Button beside AI message */}
          {showSpeakerButton && (
            <button
              type="button"
              onClick={() => onToggleSpeak?.(message)}
              aria-label={isSpeaking ? t.stopSpeakingAria : t.speakMessageAria}
              title={isSpeaking ? t.stopSpeakingAria : t.speakMessageAria}
              aria-pressed={isSpeaking}
              className={`min-h-[40px] min-w-[40px] mt-0.5 shrink-0 flex items-center justify-center rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isSpeaking
                  ? "bg-emerald-500/20 border-emerald-400/45 text-emerald-300 hover:bg-emerald-500/30"
                  : "bg-[#1B1B1F] border-white/[0.07] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]"
              }`}
            >
              {isSpeaking ? (
                <Square className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Message Actions & Timestamp */}
        {!isStreaming && (
          <div className="mt-1.5 flex items-center gap-2 text-[11px] text-zinc-500 px-1">
            <span className="tabular-nums">{formatTime(message.createdAt)}</span>

            {!message.isError && message.content && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="inline-flex items-center gap-1 py-1 px-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">{t.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{t.copy}</span>
                    </>
                  )}
                </button>
              </>
            )}

            {(message.isError || isLastAssistant) && onRetry && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1 py-1 px-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.retry}</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
