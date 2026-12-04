import { useState } from "react";
import { Plus, Trash2, X, MessageSquare, PanelLeftClose, Globe } from "lucide-react";
import type { ChatSession, UILanguage } from "../types/chat";
import type { TranslationCopy } from "../i18n/translations";
import { KathuLogo } from "./KathuLogo";
import { PWAInstallButton } from "./PWAInstallButton";

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  uiLang: UILanguage;
  t: TranslationCopy;
  isMobileOpen: boolean;
  isDesktopOpen: boolean;
  onCloseMobile: () => void;
  onCloseDesktop: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onClearAllChats: () => void;
  onChangeUILang: (lang: UILanguage) => void;
}

interface GroupedSessions {
  label: string;
  items: ChatSession[];
}

function groupSessionsByDate(sessions: ChatSession[], t: TranslationCopy): GroupedSessions[] {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfSevenDaysAgo = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const today: ChatSession[] = [];
  const yesterday: ChatSession[] = [];
  const previous: ChatSession[] = [];
  const older: ChatSession[] = [];

  for (const session of sessions) {
    if (session.messages.length === 0) continue;
    const ts = session.updatedAt;
    if (ts >= startOfToday) {
      today.push(session);
    } else if (ts >= startOfYesterday) {
      yesterday.push(session);
    } else if (ts >= startOfSevenDaysAgo) {
      previous.push(session);
    } else {
      older.push(session);
    }
  }

  const groups: GroupedSessions[] = [];
  if (today.length > 0) groups.push({ label: t.today, items: today });
  if (yesterday.length > 0) groups.push({ label: t.yesterday, items: yesterday });
  if (previous.length > 0) groups.push({ label: t.previousDays, items: previous });
  if (older.length > 0) groups.push({ label: t.older, items: older });
  return groups;
}

export function Sidebar({
  sessions,
  activeSessionId,
  uiLang,
  t,
  isMobileOpen,
  isDesktopOpen,
  onCloseMobile,
  onCloseDesktop,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onClearAllChats,
  onChangeUILang,
}: SidebarProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const savedSessions = sessions.filter((s) => s.messages.length > 0);
  const grouped = groupSessionsByDate(sessions, t);

  const handleClearClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3500);
      return;
    }
    setConfirmClear(false);
    onClearAllChats();
  };

  const sidebarContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-[#111113] text-zinc-100 select-none">
      {/* Sidebar Brand Header */}
      <div className="flex items-center justify-between px-3.5 py-3 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <KathuLogo size={32} />
          <span className="font-semibold text-[15px] tracking-tight text-zinc-50 whitespace-nowrap">
            {t.appName}
          </span>
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t.closeMenuAria}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onCloseDesktop}
            aria-label={t.closeMenuAria}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <PanelLeftClose className="w-[18px] h-[18px]" />
          </button>
        )}
      </div>

      {/* Primary New Chat Action */}
      <div className="p-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            if (isMobile) onCloseMobile();
          }}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] active:scale-[0.99] border border-white/[0.08] text-sm font-medium text-zinc-50 flex items-center justify-between transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <span className="flex items-center gap-2.5 whitespace-nowrap">
            <Plus className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{t.newChat}</span>
          </span>
        </button>
      </div>

      {/* Chat History List */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-4">
        {grouped.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <MessageSquare className="w-5 h-5 text-zinc-600 mx-auto mb-2" />
            <p className="text-xs text-zinc-500 leading-relaxed">{t.noHistory}</p>
          </div>
        ) : (
          <div className="space-y-5">
            {grouped.map((group) => (
              <div key={group.label}>
                <div className="px-2.5 pb-1.5 text-xs font-medium text-zinc-500">
                  {group.label}
                </div>
                <ul className="space-y-0.5">
                  {group.items.map((session) => {
                    const isActive = session.id === activeSessionId;
                    return (
                      <li key={session.id} className="group relative flex items-center">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectChat(session.id);
                            if (isMobile) onCloseMobile();
                          }}
                          className={`w-full min-h-[44px] text-left pl-3 pr-11 py-2 rounded-xl text-sm transition-colors flex items-center gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                            isActive
                              ? "bg-white/[0.1] text-zinc-50 font-medium"
                              : "text-zinc-300 hover:bg-white/[0.05] hover:text-zinc-100"
                          }`}
                        >
                          <span className="truncate block w-full">{session.title || t.untitledChat}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteChat(session.id);
                          }}
                          aria-label={t.deleteChat}
                          title={t.deleteChat}
                          className={`absolute right-1 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-white/[0.06] transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                            isActive ? "opacity-100" : "opacity-80 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
                          }`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Settings: App Language & Clear History */}
      <div className="p-3 border-t border-white/[0.06] space-y-2.5 shrink-0 bg-[#111113]">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 px-1 text-xs text-zinc-400">
            <Globe className="w-3.5 h-3.5 text-zinc-500" />
            <span>{t.appLanguage}</span>
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#1A1A1E] border border-white/[0.06]">
            <button
              type="button"
              onClick={() => onChangeUILang("en")}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                uiLang === "en"
                  ? "bg-white/[0.12] text-zinc-50 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeUILang("ml")}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                uiLang === "ml"
                  ? "bg-white/[0.12] text-zinc-50 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              മലയാളം
            </button>
          </div>
        </div>

        <PWAInstallButton t={t} variant="sidebar" />

        {savedSessions.length > 0 && (
          <button
            type="button"
            onClick={handleClearClick}
            className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              confirmClear
                ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]"
            }`}
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">
              {confirmClear ? t.confirmClear : t.clearAll}
            </span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:block shrink-0 border-r border-white/[0.07] transition-[width] duration-200 ease-out overflow-hidden ${
          isDesktopOpen ? "w-[272px]" : "w-0 border-r-0"
        }`}
        aria-label={t.chatHistory}
      >
        <div className="w-[272px] h-full">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex" role="dialog" aria-modal="true" aria-label={t.chatHistory}>
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[290px] max-w-[85vw] h-full border-r border-white/[0.08] shadow-2xl">
            {sidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
