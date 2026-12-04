import { useCallback, useEffect, useRef, useState } from "react";
import type { ReplyLanguage, UILanguage } from "../types/chat";
import type { TranslationCopy } from "../i18n/translations";

export type VoiceLangCode = "en-US" | "ml-IN";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as WindowWithSpeech;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function joinTranscript(base: string, spoken: string): string {
  const cleanSpoken = spoken.replace(/\s+/g, " ").trim();
  if (!cleanSpoken) return base;
  if (!base.trim()) return cleanSpoken;
  const separator = /\s$/.test(base) ? "" : " ";
  return `${base}${separator}${cleanSpoken}`;
}

interface UseSpeechRecognitionOptions {
  value: string;
  uiLang: UILanguage;
  replyLanguage: ReplyLanguage;
  t: TranslationCopy;
  onChangeText: (next: string) => void;
  onFinished?: () => void;
}

export function useSpeechRecognition({
  value,
  uiLang,
  replyLanguage,
  t,
  onChangeText,
  onFinished,
}: UseSpeechRecognitionOptions) {
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [voiceLang, setVoiceLang] = useState<VoiceLangCode>(() =>
    replyLanguage === "ml" || (replyLanguage === "auto" && uiLang === "ml")
      ? "ml-IN"
      : "en-US"
  );

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef("");
  const latestFinalRef = useRef("");
  const valueRef = useRef(value);
  const onChangeTextRef = useRef(onChangeText);
  const onFinishedRef = useRef(onFinished);
  const tRef = useRef(t);
  const manualStopRef = useRef(false);

  valueRef.current = value;
  onChangeTextRef.current = onChangeText;
  onFinishedRef.current = onFinished;
  tRef.current = t;

  // Keep default voice recognition language synced with user's language selection when idle
  useEffect(() => {
    if (isListening) return;
    if (replyLanguage === "ml") {
      setVoiceLang("ml-IN");
    } else if (replyLanguage === "en") {
      setVoiceLang("en-US");
    } else {
      setVoiceLang(uiLang === "ml" ? "ml-IN" : "en-US");
    }
  }, [replyLanguage, uiLang, isListening]);

  const clearMicError = useCallback(() => {
    setMicError(null);
  }, []);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
  }, []);

  const startWithLang = useCallback((langToUse: VoiceLangCode) => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(tRef.current.micUnsupported);
      return;
    }

    // Stop any previous instance cleanly
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    setMicError(null);
    manualStopRef.current = false;
    baseTextRef.current = valueRef.current;
    latestFinalRef.current = "";

    try {
      const recognition = new Ctor();
      recognition.lang = langToUse;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let finalTranscript = "";
        let interimTranscript = "";

        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result?.[0]?.transcript ?? "";
          if (!text) continue;
          if (result.isFinal) {
            finalTranscript += (finalTranscript ? " " : "") + text.trim();
          } else {
            interimTranscript += (interimTranscript ? " " : "") + text.trim();
          }
        }

        latestFinalRef.current = finalTranscript;
        const combinedSpoken = [finalTranscript, interimTranscript]
          .filter(Boolean)
          .join(" ");
        onChangeTextRef.current(joinTranscript(baseTextRef.current, combinedSpoken));
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        const code = event?.error;
        if (code === "aborted" && manualStopRef.current) {
          return;
        }
        const copy = tRef.current;
        if (code === "not-allowed" || code === "service-not-allowed") {
          setMicError(copy.micPermissionDenied);
        } else if (code === "audio-capture") {
          setMicError(copy.micNoHardware);
        } else if (code === "no-speech") {
          setMicError(copy.micNoSpeech);
        } else if (code === "network") {
          setMicError(copy.micNetworkError);
        } else {
          setMicError(copy.micGenericError);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        if (latestFinalRef.current) {
          const finalized = joinTranscript(baseTextRef.current, latestFinalRef.current);
          baseTextRef.current = finalized;
          onChangeTextRef.current(finalized);
        }
        recognitionRef.current = null;
        setIsListening(false);
        onFinishedRef.current?.();
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setMicError(tRef.current.micGenericError);
    }
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startWithLang(voiceLang);
    }
  }, [isListening, startWithLang, stopListening, voiceLang]);

  const switchVoiceLang = useCallback(
    (nextLang: VoiceLangCode) => {
      setVoiceLang(nextLang);
      setMicError(null);
      if (isListening) {
        if (recognitionRef.current) {
          try {
            recognitionRef.current.onend = null;
            recognitionRef.current.onerror = null;
            recognitionRef.current.onresult = null;
            recognitionRef.current.stop();
          } catch {
            // Ignore
          }
          recognitionRef.current = null;
        }
        if (latestFinalRef.current) {
          const committed = joinTranscript(baseTextRef.current, latestFinalRef.current);
          baseTextRef.current = committed;
          valueRef.current = committed;
          onChangeTextRef.current(committed);
        }
        setTimeout(() => {
          startWithLang(nextLang);
        }, 120);
      }
    },
    [isListening, startWithLang]
  );

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  return {
    isListening,
    micError,
    voiceLang,
    isSupported: typeof window !== "undefined" ? Boolean(getSpeechRecognitionCtor()) : true,
    toggleListening,
    stopListening,
    switchVoiceLang,
    clearMicError,
  };
}
