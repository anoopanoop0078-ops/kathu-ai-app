import { useCallback, useEffect, useRef, useState } from "react";
import type { TranslationCopy } from "../i18n/translations";

const STORAGE_TTS_MUTED_KEY = "kathu_ai_tts_muted_v1";

function loadInitialMuted(): boolean {
  try {
    return localStorage.getItem(STORAGE_TTS_MUTED_KEY) === "true";
  } catch {
    return false;
  }
}

function cleanTextForSpeech(markdown: string): string {
  return (
    markdown
      // Remove fenced code blocks' triple backticks & language tags
      .replace(/```[\w-]*\n?/g, " ")
      // Replace markdown links [label](url) with just label
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
      // Remove pictographic emojis so TTS reads only natural words
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, " ")
      // Remove inline code ticks, bold/italic markers, headings, blockquotes, horizontal rules
      .replace(/[`*_~>#]/g, " ")
      // Remove standalone bullet markers at line starts
      .replace(/^\s*[-+]\s+/gm, " ")
      // Collapse whitespace
      .replace(/\s+/g, " ")
      .trim()
  );
}

function detectLanguage(text: string): "ml" | "en" {
  const malayalamMatches = text.match(/[\u0D00-\u0D7F]/g);
  const latinMatches = text.match(/[A-Za-z]/g);
  const mlCount = malayalamMatches ? malayalamMatches.length : 0;
  const enCount = latinMatches ? latinMatches.length : 0;

  if (mlCount === 0) return "en";
  if (mlCount >= enCount || mlCount >= 12) return "ml";
  return "en";
}

function scoreVoice(voice: SpeechSynthesisVoice, targetLang: "ml" | "en"): number {
  const lang = voice.lang.toLowerCase();
  const name = voice.name.toLowerCase();

  if (targetLang === "ml") {
    if (!lang.startsWith("ml")) return -1;
  } else {
    if (!lang.startsWith("en")) return -1;
  }

  let score = 10;

  if (targetLang === "ml") {
    if (lang === "ml-in") score += 20;
  } else {
    if (lang === "en-in") score += 18;
    else if (lang === "en-us") score += 16;
    else if (lang === "en-gb") score += 14;
  }

  if (/natural|neural|online|enhanced|premium/i.test(name)) score += 35;
  if (/google/i.test(name)) score += 25;
  if (/microsoft/i.test(name)) score += 15;
  if (/samantha|ava|serena|daniel|rishi|veena|aditi|lekha|sobhana|midhun|neerja/i.test(name)) {
    score += 20;
  }
  if (!voice.localService) score += 10;
  if (voice.default) score += 5;

  return score;
}

function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: "ml" | "en"
): SpeechSynthesisVoice | null {
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (const voice of voices) {
    const score = scoreVoice(voice, targetLang);
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }
  return best;
}

function splitIntoSpeakableChunks(text: string, maxLength = 200): string[] {
  if (text.length <= maxLength) return [text];

  const sentences = text.split(/(?<=[.!?।])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if (!sentence.trim()) continue;
    if (current && current.length + 1 + sentence.length > maxLength) {
      chunks.push(current.trim());
      current = sentence;
    } else if (!current && sentence.length > maxLength) {
      // Split overly long sentence on commas or spaces
      const words = sentence.split(/\s+/);
      let part = "";
      for (const word of words) {
        if (part && part.length + 1 + word.length > maxLength) {
          chunks.push(part.trim());
          part = word;
        } else {
          part = part ? `${part} ${word}` : word;
        }
      }
      if (part) current = part;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks.length > 0 ? chunks : [text];
}

export function useSpeechSynthesis(t: TranslationCopy) {
  const isSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined";

  const [isMuted, setIsMuted] = useState<boolean>(loadInitialMuted);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() =>
    isSupported ? window.speechSynthesis.getVoices() : []
  );

  const isMutedRef = useRef(isMuted);
  const playbackRunIdRef = useRef(0);
  const voicesRef = useRef(voices);
  const tRef = useRef(t);

  isMutedRef.current = isMuted;
  voicesRef.current = voices;
  tRef.current = t;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TTS_MUTED_KEY, String(isMuted));
    } catch {
      // Ignore storage failures
    }
  }, [isMuted]);

  useEffect(() => {
    if (!isSupported) return;
    const synth = window.speechSynthesis;

    const handleVoicesChanged = () => {
      setVoices(synth.getVoices());
    };

    handleVoicesChanged();
    synth.addEventListener?.("voiceschanged", handleVoicesChanged);
    return () => {
      synth.removeEventListener?.("voiceschanged", handleVoicesChanged);
    };
  }, [isSupported]);

  const stopSpeaking = useCallback(() => {
    playbackRunIdRef.current += 1;
    if (isSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setSpeakingMessageId(null);
  }, [isSupported]);

  const clearTtsNotice = useCallback(() => {
    setTtsNotice(null);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        stopSpeaking();
      }
      return next;
    });
    setTtsNotice(null);
  }, [stopSpeaking]);

  const speakMessage = useCallback(
    (messageId: string, rawText: string, options?: { auto?: boolean }) => {
      const isAuto = Boolean(options?.auto);
      if (isAuto && isMutedRef.current) return;

      const cleaned = cleanTextForSpeech(rawText);
      if (!cleaned) return;

      if (!isSupported) {
        if (!isAuto) {
          setTtsNotice(tRef.current.ttsUnsupportedBrowser);
        }
        return;
      }

      const synth = window.speechSynthesis;
      const availableVoices =
        voicesRef.current.length > 0 ? voicesRef.current : synth.getVoices();
      const targetLang = detectLanguage(cleaned);
      const selectedVoice = pickBestVoice(availableVoices, targetLang);

      // If browser reports available voices and none support Malayalam, handle gracefully
      if (targetLang === "ml" && availableVoices.length > 0 && !selectedVoice) {
        stopSpeaking();
        setTtsNotice(tRef.current.ttsUnsupportedMalayalam);
        return;
      }

      stopSpeaking();
      setTtsNotice(null);

      const runId = playbackRunIdRef.current;
      const chunks = splitIntoSpeakableChunks(cleaned);
      setSpeakingMessageId(messageId);

      let index = 0;

      const speakNextChunk = () => {
        if (playbackRunIdRef.current !== runId) return;
        if (index >= chunks.length) {
          setSpeakingMessageId((prev) => (prev === messageId ? null : prev));
          return;
        }

        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        utterance.lang = selectedVoice?.lang ?? (targetLang === "ml" ? "ml-IN" : "en-US");
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }
        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        utterance.onend = () => {
          if (playbackRunIdRef.current !== runId) return;
          index += 1;
          speakNextChunk();
        };

        utterance.onerror = (event) => {
          if (playbackRunIdRef.current !== runId) return;
          const errCode = event?.error;
          setSpeakingMessageId((prev) => (prev === messageId ? null : prev));

          if (errCode === "canceled" || errCode === "interrupted") {
            return;
          }
          if (errCode === "not-allowed" && isAuto) {
            // Mobile browsers can block non-gesture autoplay; fail silently since user can tap Speaker
            return;
          }
          if (targetLang === "ml" && (errCode === "language-unavailable" || errCode === "voice-unavailable")) {
            setTtsNotice(tRef.current.ttsUnsupportedMalayalam);
          } else if (!isAuto) {
            setTtsNotice(tRef.current.ttsPlaybackFailed);
          }
        };

        try {
          synth.speak(utterance);
        } catch {
          if (playbackRunIdRef.current === runId) {
            setSpeakingMessageId(null);
            if (!isAuto) {
              setTtsNotice(tRef.current.ttsPlaybackFailed);
            }
          }
        }
      };

      speakNextChunk();
    },
    [isSupported, stopSpeaking]
  );

  // Stop speech cleanly on unmount
  useEffect(() => {
    return () => {
      if (isSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, [isSupported]);

  return {
    isMuted,
    speakingMessageId,
    ttsNotice,
    toggleMute,
    speakMessage,
    stopSpeaking,
    clearTtsNotice,
  };
}
