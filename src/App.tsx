import { useEffect, useRef, useState, useCallback } from "react";
import { Menu, PanelLeftOpen, SquarePen, Volume2, VolumeX, AlertCircle, X, WifiOff } from "lucide-react";
import { TRANSLATIONS } from "./i18n/translations";
import type { ChatMessage, ChatSession, ReplyLanguage, UILanguage } from "./types/chat";
import { KathuLogo } from "./components/KathuLogo";
import { Sidebar } from "./components/Sidebar";
import { EmptyState } from "./components/EmptyState";
import { MessageBubble } from "./components/MessageBubble";
import { ChatComposer } from "./components/ChatComposer";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { useSpeechSynthesis } from "./hooks/useSpeechSynthesis";
import { useOnlineStatus } from "./hooks/useOnlineStatus";

const STORAGE_SESSIONS_KEY = "kathu_ai_sessions_v1";
const STORAGE_ACTIVE_ID_KEY = "kathu_ai_active_id_v1";
const STORAGE_UI_LANG_KEY = "kathu_ai_ui_lang_v1";
const STORAGE_REPLY_LANG_KEY = "kathu_ai_reply_lang_v1";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createEmptySession(): ChatSession {
  const now = Date.now();
  return {
    id: createId(),
    title: "",
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

function deriveChatTitle(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= 42) return cleaned;
  return `${cleaned.slice(0, 40)}…`;
}

function loadInitialSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_SESSIONS_KEY);
    if (!raw) return [createEmptySession()];
    const parsed = JSON.parse(raw) as ChatSession[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Remove any unfinished empty assistant placeholders left by an interrupted session
      return parsed.map((session) => ({
        ...session,
        messages: Array.isArray(session.messages)
          ? session.messages.filter((m) => m.role === "user" || m.content.trim().length > 0)
          : [],
      }));
    }
  } catch {
    // Ignore corrupted storage
  }
  return [createEmptySession()];
}

function loadInitialUILang(): UILanguage {
  try {
    const val = localStorage.getItem(STORAGE_UI_LANG_KEY);
    if (val === "ml" || val === "en") return val;
  } catch {
    // Ignore
  }
  return "en";
}

function loadInitialReplyLang(): ReplyLanguage {
  try {
    const val = localStorage.getItem(STORAGE_REPLY_LANG_KEY);
    if (val === "auto" || val === "en" || val === "ml") return val;
  } catch {
    // Ignore
  }
  return "auto";
}

function mapErrorByCode(
  code: string | undefined,
  serverMessage: string | undefined,
  t: (typeof TRANSLATIONS)["en"]
): string {
  if (code === "EMPTY_RESPONSE") return t.emptyResponse;
  if (code === "SERVICE_UNAVAILABLE") return t.serviceUnavailable;
  if (code === "RATE_LIMIT") return t.rateLimitError;
  return serverMessage || t.networkError;
}

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>(loadInitialSessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_ACTIVE_ID_KEY);
      if (savedId) return savedId;
    } catch {
      // Ignore
    }
    return "";
  });

  const [uiLang, setUiLang] = useState<UILanguage>(loadInitialUILang);
  const [replyLanguage, setReplyLanguage] = useState<ReplyLanguage>(loadInitialReplyLang);
  const [inputValue, setInputValue] = useState("");
  const [streamingSessionId, setStreamingSessionId] = useState<string | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);

  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = useRef(true);

  const t = TRANSLATIONS[uiLang];
  const isOnline = useOnlineStatus();

  const {
    isMuted,
    speakingMessageId,
    ttsNotice,
    toggleMute,
    speakMessage,
    stopSpeaking,
    clearTtsNotice,
  } = useSpeechSynthesis(t);

  // Ensure activeSessionId always points to an existing session
  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  useEffect(() => {
    if (activeSession && activeSession.id !== activeSessionId) {
      setActiveSessionId(activeSession.id);
    }
  }, [activeSession, activeSessionId]);

  // Persist sessions
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SESSIONS_KEY, JSON.stringify(sessions));
    } catch {
      // Storage quota exceeded or unavailable
    }
  }, [sessions]);

  useEffect(() => {
    try {
      if (activeSession?.id) {
        localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeSession.id);
      }
    } catch {
      // Ignore
    }
  }, [activeSession?.id]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_UI_LANG_KEY, uiLang);
      document.documentElement.lang = uiLang === "ml" ? "ml" : "en";
    } catch {
      // Ignore
    }
  }, [uiLang]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REPLY_LANG_KEY, replyLanguage);
    } catch {
      // Ignore
    }
  }, [replyLanguage]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "auto") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 120;
  };

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      scrollToBottom("auto");
    }
  }, [activeSession?.messages, scrollToBottom]);

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStreamingSessionId(null);
  }, []);

  const streamAssistantResponse = useCallback(
    async (sessionId: string, conversationHistory: ChatMessage[], assistantMsgId: string) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setStreamingSessionId(sessionId);
      shouldAutoScrollRef.current = true;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: conversationHistory
              .filter((m) => !m.isError && m.content.trim().length > 0)
              .map((m) => ({ role: m.role, content: m.content })),
            replyLanguage,
            uiLanguage: uiLang,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let errMsg = t.networkError;
          try {
            const errJson = (await response.json()) as { error?: string; code?: string };
            errMsg = mapErrorByCode(errJson?.code, errJson?.error, t);
          } catch {
            // Keep default error
          }
          throw new Error(errMsg);
        }

        if (!response.body) {
          throw new Error(t.networkError);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let accumulatedText = "";

        const processEventChunk = (eventChunk: string) => {
          const lines = eventChunk.split(/\r?\n/);
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const payloadStr = line.slice(6).trim();
            if (!payloadStr) continue;

            let payload: { text?: string; done?: boolean; error?: string; code?: string };
            try {
              payload = JSON.parse(payloadStr) as {
                text?: string;
                done?: boolean;
                error?: string;
                code?: string;
              };
            } catch {
              continue;
            }

            if (payload.error) {
              throw new Error(mapErrorByCode(payload.code, payload.error, t));
            }

            if (payload.text) {
              accumulatedText += payload.text;
              const currentContent = accumulatedText;
              setSessions((prev) =>
                prev.map((session) => {
                  if (session.id !== sessionId) return session;
                  return {
                    ...session,
                    updatedAt: Date.now(),
                    messages: session.messages.map((msg) =>
                      msg.id === assistantMsgId ? { ...msg, content: currentContent } : msg
                    ),
                  };
                })
              );
            }
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            buffer += decoder.decode();
            if (buffer.trim()) {
              processEventChunk(buffer);
            }
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split(/\r?\n\r?\n/);
          buffer = events.pop() ?? "";

          for (const eventChunk of events) {
            processEventChunk(eventChunk);
          }
        }

        if (accumulatedText.trim().length === 0) {
          throw new Error(t.emptyResponse);
        }

        speakMessage(assistantMsgId, accumulatedText, { auto: true });
      } catch (err) {
        if ((err as Error)?.name === "AbortError") {
          return;
        }
        const errorMessage =
          err instanceof Error && err.message ? err.message : t.networkError;
        setSessions((prev) =>
          prev.map((session) => {
            if (session.id !== sessionId) return session;
            return {
              ...session,
              updatedAt: Date.now(),
              messages: session.messages.map((msg) =>
                msg.id === assistantMsgId
                  ? {
                      ...msg,
                      content: msg.content ? `${msg.content}\n\n${errorMessage}` : errorMessage,
                      isError: !msg.content,
                    }
                  : msg
              ),
            };
          })
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setStreamingSessionId((prev) => (prev === sessionId ? null : prev));
      }
    },
    [replyLanguage, speakMessage, t, uiLang]
  );

  const sendMessage = useCallback(
    (overrideText?: string) => {
      const text = (overrideText ?? inputValue).trim();
      if (!text || !activeSession || streamingSessionId) return;

      stopSpeaking();

      const now = Date.now();
      const userMsg: ChatMessage = {
        id: createId(),
        role: "user",
        content: text,
        createdAt: now,
      };
      const assistantMsg: ChatMessage = {
        id: createId(),
        role: "assistant",
        content: "",
        createdAt: now + 1,
      };

      const nextHistory = [...activeSession.messages, userMsg];
      const nextTitle = activeSession.title || deriveChatTitle(text);

      setSessions((prev) =>
        prev.map((session) => {
          if (session.id !== activeSession.id) return session;
          return {
            ...session,
            title: nextTitle,
            updatedAt: now,
            messages: [...nextHistory, assistantMsg],
          };
        })
      );

      if (!overrideText) {
        setInputValue("");
      }
      shouldAutoScrollRef.current = true;
      void streamAssistantResponse(activeSession.id, nextHistory, assistantMsg.id);
    },
    [activeSession, inputValue, stopSpeaking, streamingSessionId, streamAssistantResponse]
  );

  const handleRetryLast = useCallback(() => {
    if (!activeSession || streamingSessionId) return;
    stopSpeaking();
    const msgs = activeSession.messages;
    if (msgs.length === 0) return;

    // Find the last user message and truncate any trailing assistant response/error after it
    let lastUserIndex = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === "user") {
        lastUserIndex = i;
        break;
      }
    }
    if (lastUserIndex === -1) return;

    const historyUpToUser = msgs.slice(0, lastUserIndex + 1);
    const assistantMsg: ChatMessage = {
      id: createId(),
      role: "assistant",
      content: "",
      createdAt: Date.now(),
    };

    setSessions((prev) =>
      prev.map((session) => {
        if (session.id !== activeSession.id) return session;
        return {
          ...session,
          updatedAt: Date.now(),
          messages: [...historyUpToUser, assistantMsg],
        };
      })
    );

    void streamAssistantResponse(activeSession.id, historyUpToUser, assistantMsg.id);
  }, [activeSession, stopSpeaking, streamingSessionId, streamAssistantResponse]);

  const handleNewChat = useCallback(() => {
    stopGeneration();
    stopSpeaking();
    setInputValue("");

    // Reuse existing empty session if already on one
    if (activeSession && activeSession.messages.length === 0) {
      return;
    }

    const existingEmpty = sessions.find((s) => s.messages.length === 0);
    if (existingEmpty) {
      setActiveSessionId(existingEmpty.id);
      return;
    }

    const fresh = createEmptySession();
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
  }, [activeSession, sessions, stopGeneration, stopSpeaking]);

  const handleSelectChat = useCallback(
    (id: string) => {
      if (id === activeSession?.id) return;
      stopGeneration();
      stopSpeaking();
      setActiveSessionId(id);
      shouldAutoScrollRef.current = true;
    },
    [activeSession?.id, stopGeneration, stopSpeaking]
  );

  const handleDeleteChat = useCallback(
    (id: string) => {
      if (streamingSessionId === id) {
        stopGeneration();
      }
      if (id === activeSessionId) {
        stopSpeaking();
      }
      setSessions((prev) => {
        const filtered = prev.filter((s) => s.id !== id);
        if (filtered.length === 0) {
          const fresh = createEmptySession();
          setActiveSessionId(fresh.id);
          return [fresh];
        }
        if (id === activeSessionId) {
          setActiveSessionId(filtered[0].id);
        }
        return filtered;
      });
    },
    [activeSessionId, stopGeneration, stopSpeaking, streamingSessionId]
  );

  const handleClearAllChats = useCallback(() => {
    stopGeneration();
    stopSpeaking();
    const fresh = createEmptySession();
    setSessions([fresh]);
    setActiveSessionId(fresh.id);
  }, [stopGeneration, stopSpeaking]);

  const handleToggleSpeak = useCallback(
    (msg: ChatMessage) => {
      if (speakingMessageId === msg.id) {
        stopSpeaking();
      } else {
        speakMessage(msg.id, msg.content, { auto: false });
      }
    },
    [speakMessage, speakingMessageId, stopSpeaking]
  );

  const messages = activeSession?.messages ?? [];
  const isGeneratingCurrent = streamingSessionId === activeSession?.id;
  const lastAssistantId = [...messages].reverse().find((m) => m.role === "assistant")?.id;

  return (
    <div className="h-[100dvh] w-full flex bg-[#141416] text-zinc-100 overflow-hidden">
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSession?.id ?? ""}
        uiLang={uiLang}
        t={t}
        isMobileOpen={isMobileSidebarOpen}
        isDesktopOpen={isDesktopSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onCloseDesktop={() => setIsDesktopSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        onClearAllChats={handleClearAllChats}
        onChangeUILang={setUiLang}
      />

      {/* Main Chat Workspace */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Compact Responsive Top Bar */}
        <header className="h-[52px] shrink-0 px-2.5 sm:px-4 border-b border-white/[0.06] bg-[#141416]/95 backdrop-blur-md flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label={t.openMenuAria}
              className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Desktop Open Sidebar Button (only when collapsed) */}
            {!isDesktopSidebarOpen && (
              <div className="hidden md:flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsDesktopSidebarOpen(true)}
                  aria-label={t.openMenuAria}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <PanelLeftOpen className="w-[18px] h-[18px]" />
                </button>
                <button
                  type="button"
                  onClick={handleNewChat}
                  aria-label={t.newChat}
                  title={t.newChat}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <SquarePen className="w-[18px] h-[18px]" />
                </button>
              </div>
            )}

            {/* Brand Title / Active Chat Context */}
            <div className="flex items-center gap-2 min-w-0 md:pl-1">
              {!isDesktopSidebarOpen && <KathuLogo size={26} className="hidden md:inline-flex" />}
              <span className="hidden md:inline text-sm font-semibold text-zinc-100 truncate">
                {activeSession?.title || t.appName}
              </span>
            </div>
          </div>

          {/* Mobile Center Brand Wordmark */}
          <div className="md:hidden flex items-center gap-2 min-w-0">
            <KathuLogo size={26} />
            <span className="text-[15px] font-semibold tracking-tight text-zinc-50 whitespace-nowrap">
              {t.appName}
            </span>
          </div>

          {/* Right Quick Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton t={t} variant="header" />

            {/* Mute / Unmute Voice Replies Toggle */}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? t.unmuteVoiceAria : t.muteVoiceAria}
              title={isMuted ? t.unmuteVoiceAria : t.muteVoiceAria}
              aria-pressed={!isMuted}
              className={`min-h-[44px] min-w-[44px] md:min-h-[34px] md:min-w-0 md:px-2.5 flex items-center justify-center gap-1.5 rounded-xl md:rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isMuted
                  ? "border-transparent md:border-white/[0.07] bg-transparent md:bg-[#1C1C20] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]"
                  : "border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
              }`}
            >
              {isMuted ? (
                <VolumeX className="w-[18px] h-[18px] md:w-3.5 md:h-3.5 shrink-0" />
              ) : (
                <Volume2 className="w-[18px] h-[18px] md:w-3.5 md:h-3.5 shrink-0" />
              )}
              <span className="hidden md:inline text-xs font-medium whitespace-nowrap">
                {isMuted ? t.voiceMutedLabel : t.voiceOnLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={handleNewChat}
              aria-label={t.newChat}
              title={t.newChat}
              className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <SquarePen className="w-5 h-5" />
            </button>

            {/* Quick UI Language Toggle in Desktop Header */}
            <div className="hidden md:flex items-center gap-1 p-0.5 rounded-lg bg-[#1C1C20] border border-white/[0.07]">
              <button
                type="button"
                onClick={() => setUiLang("en")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  uiLang === "en"
                    ? "bg-white/[0.12] text-zinc-50"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setUiLang("ml")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  uiLang === "ml"
                    ? "bg-white/[0.12] text-zinc-50"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                മലയാളം
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Message Thread or Welcome Screen */}
        <main
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto flex flex-col"
        >
          {messages.length === 0 ? (
            <EmptyState
              uiLang={uiLang}
              t={t}
              onChangeUILang={setUiLang}
              onSelectPrompt={(prompt) => sendMessage(prompt)}
            />
          ) : (
            <div className="w-full max-w-3xl mx-auto px-3.5 sm:px-6 py-5 sm:py-7 space-y-5">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isStreaming={isGeneratingCurrent && msg.id === lastAssistantId}
                  isLastAssistant={msg.id === lastAssistantId}
                  isSpeaking={speakingMessageId === msg.id}
                  t={t}
                  onRetry={handleRetryLast}
                  onToggleSpeak={handleToggleSpeak}
                />
              ))}
            </div>
          )}
        </main>

        {/* Non-intrusive Offline Connectivity Notice */}
        {!isOnline && (
          <div className="px-3 sm:px-6 pb-1 shrink-0">
            <div
              role="status"
              className="max-w-3xl mx-auto flex items-center gap-2 rounded-xl bg-amber-950/35 border border-amber-500/30 px-3.5 py-2 text-xs text-amber-100"
            >
              <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="leading-relaxed">{t.offlineNotice}</span>
            </div>
          </div>
        )}

        {/* Graceful Voice Playback Notice when unsupported on device/language */}
        {ttsNotice && (
          <div className="px-3 sm:px-6 pb-1 shrink-0">
            <div
              role="status"
              className="max-w-3xl mx-auto flex items-start justify-between gap-2.5 rounded-xl bg-zinc-800/80 border border-white/[0.1] px-3.5 py-2 text-xs text-zinc-200"
            >
              <div className="flex items-start gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{ttsNotice}</span>
              </div>
              <button
                type="button"
                onClick={clearTtsNotice}
                aria-label={t.dismissErrorAria}
                className="min-h-[28px] min-w-[28px] -mr-1 -mt-0.5 flex items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Sticky Bottom Input Composer */}
        <ChatComposer
          value={inputValue}
          isGenerating={isGeneratingCurrent}
          uiLang={uiLang}
          replyLanguage={replyLanguage}
          t={t}
          onChange={setInputValue}
          onChangeReplyLanguage={setReplyLanguage}
          onSend={() => sendMessage()}
          onStop={stopGeneration}
          onStartVoiceInput={stopSpeaking}
        />
      </div>
    </div>
  );
}
