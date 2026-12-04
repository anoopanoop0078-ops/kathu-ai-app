import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.1-flash-lite";

interface ChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

type ReplyLanguage = "auto" | "en" | "ml";
type UILanguage = "en" | "ml";

function buildSystemInstruction(
  replyLanguage: ReplyLanguage,
  uiLanguage: UILanguage = "en"
): string {
  const greetingExample =
    replyLanguage === "ml" || (replyLanguage === "auto" && uiLanguage === "ml")
      ? "for example 'ഹായ്! സുഖമാണോ?' in Malayalam or 'Hi! How are you doing?' in English"
      : "for example 'Hi! How are you doing?' in English or 'ഹായ്! സുഖമാണോ?' in Malayalam";

  const baseInstruction = [
    "You are KATHU AI, a warm, natural, and beginner-friendly AI assistant fluent in both Malayalam (മലയാളം) and English.",
    "Treat emojis sent by the user as natural greetings, emotions, reactions, and expressions, and respond directly like a friendly human conversational partner.",
    "Never explain what an emoji means and never narrate or describe the user's action (for example, do not say 'You sent a waving emoji' or 'That emoji means hello') unless the user explicitly asks for the meaning.",
    `When a user sends a greeting emoji like 👋 or 🙏, reply warmly and concisely—${greetingExample}.`,
    "When a user sends emotion or reaction emojis (such as 😊, 😢, ❤️, 👍, 😂, 🤔), respond naturally to the feeling or reaction in 1–2 short, friendly sentences.",
    "Keep everyday replies concise, warm, and conversational; when explaining topics, keep explanations simple and well-formatted without unnecessary jargon.",
  ];

  if (replyLanguage === "ml") {
    baseInstruction.push(
      "Always reply in natural, clear, easy-to-understand Malayalam script (മലയാളം), unless the user explicitly asks for English words or code."
    );
  } else if (replyLanguage === "en") {
    baseInstruction.push(
      "Always reply in clear, simple English, unless the user explicitly asks for Malayalam words or translations."
    );
  } else {
    const fallbackRule =
      uiLanguage === "ml"
        ? "If a message contains only emojis or symbols with no words, match the language of earlier messages in the conversation; if there are no earlier words in the conversation, ALWAYS reply in natural, friendly Malayalam script."
        : "If a message contains only emojis or symbols with no words, match the language of earlier messages in the conversation; if there are no earlier words in the conversation, ALWAYS reply in clear, friendly English.";
    baseInstruction.push(
      `Automatically match the user's language: reply in natural Malayalam (മലയാളം) when the user writes in Malayalam, and reply in clear English when the user writes in English. If the user writes Malayalam in English letters (Manglish), reply warmly in easy-to-read Malayalam script unless they ask for Manglish. ${fallbackRule}`
    );
  }

  return baseInstruction.join(" ");
}

function extractErrorDetails(err: unknown): { status: number; rawMessage: string } {
  const errorObj = err as {
    status?: number;
    statusCode?: number;
    code?: string | number;
    message?: string;
  };

  let status =
    typeof errorObj?.status === "number"
      ? errorObj.status
      : typeof errorObj?.statusCode === "number"
        ? errorObj.statusCode
        : 500;

  let rawMessage = errorObj?.message || String(err || "Unknown error");

  if (rawMessage.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(rawMessage) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error) {
        if (typeof parsed.error.code === "number") {
          status = parsed.error.code;
        }
        if (parsed.error.message) {
          rawMessage = parsed.error.message;
          if (rawMessage.trim().startsWith("{")) {
            const inner = JSON.parse(rawMessage) as {
              error?: { code?: number; message?: string; status?: string };
            };
            if (inner?.error?.message) {
              rawMessage = inner.error.message;
            }
            if (typeof inner?.error?.code === "number") {
              status = inner.error.code;
            }
          }
        }
      }
    } catch {
      // Keep rawMessage as-is
    }
  }

  return { status, rawMessage };
}

function isRetryableError(err: unknown): boolean {
  const { status, rawMessage } = extractErrorDetails(err);
  const lower = rawMessage.toLowerCase();
  return (
    status === 503 ||
    status === 502 ||
    status === 504 ||
    status === 429 ||
    lower.includes("high demand") ||
    lower.includes("unavailable") ||
    lower.includes("temporarily") ||
    lower.includes("timeout") ||
    lower.includes("aborted")
  );
}

function formatApiError(err: unknown): { status: number; message: string; code: string } {
  const { status, rawMessage } = extractErrorDetails(err);

  if (
    status === 400 &&
    (rawMessage.includes("API_KEY_INVALID") || rawMessage.toLowerCase().includes("api key"))
  ) {
    return {
      status: 400,
      code: "API_KEY_ERROR",
      message: "API key is invalid. Please check your Gemini API key in Settings > Secrets.",
    };
  }

  if (
    status === 401 ||
    status === 403 ||
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED")
  ) {
    return {
      status: 403,
      code: "API_KEY_ERROR",
      message: "API key is missing or lacks permission. Please check your Gemini API key in Settings > Secrets.",
    };
  }

  if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      code: "RATE_LIMIT",
      message: "Too many requests right now. Please wait a moment and try again.",
    };
  }

  if (status === 503 || rawMessage.toLowerCase().includes("high demand") || rawMessage.includes("UNAVAILABLE")) {
    return {
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "KATHU AI is experiencing high demand right now. Please try again in a moment.",
    };
  }

  if (status === 404 || rawMessage.includes("NOT_FOUND")) {
    return {
      status: 404,
      code: "MODEL_NOT_FOUND",
      message: "The selected AI model is currently unavailable.",
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    code: "GENERATION_FAILED",
    message: "Unable to generate a response right now. Please try again.",
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function openStreamWithTimeout(
  ai: GoogleGenAI,
  model: string,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>,
  systemInstruction: string,
  timeoutMs: number,
  clientSignal: AbortSignal
) {
  const timeoutController = new AbortController();
  const timer = setTimeout(() => timeoutController.abort(new Error("REQUEST_TIMEOUT")), timeoutMs);
  const combinedSignal = AbortSignal.any([timeoutController.signal, clientSignal]);

  try {
    return await ai.models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction,
        abortSignal: combinedSignal,
        ...(model === PRIMARY_MODEL
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function openStreamWithRetry(
  ai: GoogleGenAI,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>,
  systemInstruction: string,
  isClosed: () => boolean,
  clientSignal: AbortSignal
) {
  const attempts = [
    { model: PRIMARY_MODEL, delayMs: 0, timeoutMs: 20000 },
    { model: FALLBACK_MODEL, delayMs: 250, timeoutMs: 20000 },
    { model: PRIMARY_MODEL, delayMs: 400, timeoutMs: 20000 },
  ];

  let lastErr: unknown;

  for (const attempt of attempts) {
    if (isClosed() || clientSignal.aborted) {
      throw new Error("CLIENT_CLOSED");
    }
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
      if (isClosed() || clientSignal.aborted) {
        throw new Error("CLIENT_CLOSED");
      }
    }

    try {
      return await openStreamWithTimeout(
        ai,
        attempt.model,
        contents,
        systemInstruction,
        attempt.timeoutMs,
        clientSignal
      );
    } catch (err) {
      if (isClosed() || clientSignal.aborted) {
        throw new Error("CLIENT_CLOSED");
      }
      lastErr = err;
      if (!isRetryableError(err)) {
        throw err;
      }
    }
  }

  throw lastErr;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/chat", async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        code: "API_KEY_MISSING",
        error: "Gemini API key is not configured. Please check Settings > Secrets.",
      });
      return;
    }

    const body = req.body as {
      messages?: unknown;
      replyLanguage?: unknown;
      uiLanguage?: unknown;
    };
    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({
        code: "INVALID_REQUEST",
        error: "Please enter a message before sending.",
      });
      return;
    }

    const sanitizedMessages: ChatMessageInput[] = body.messages
      .filter(
        (m): m is ChatMessageInput =>
          Boolean(m) &&
          typeof m === "object" &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.trim().length > 0
      )
      .slice(-30);

    if (sanitizedMessages.length === 0 || sanitizedMessages[sanitizedMessages.length - 1].role !== "user") {
      res.status(400).json({
        code: "INVALID_REQUEST",
        error: "A valid user message is required.",
      });
      return;
    }

    const replyLanguage: ReplyLanguage =
      body.replyLanguage === "en" || body.replyLanguage === "ml" ? body.replyLanguage : "auto";
    const uiLanguage: UILanguage = body.uiLanguage === "ml" ? "ml" : "en";
    const hasConversationWords = sanitizedMessages.some((msg) =>
      /[A-Za-z\u0D00-\u0D7F]/.test(msg.content)
    );
    const effectiveReplyLanguage: ReplyLanguage =
      replyLanguage === "auto" && !hasConversationWords ? uiLanguage : replyLanguage;

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const contents = sanitizedMessages.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    let streamClosed = false;
    const clientAbortController = new AbortController();
    res.on("close", () => {
      if (!res.writableEnded) {
        streamClosed = true;
        clientAbortController.abort();
      }
    });

    try {
      const systemInstruction = buildSystemInstruction(effectiveReplyLanguage, uiLanguage);
      const stream = await openStreamWithRetry(
        ai,
        contents,
        systemInstruction,
        () => streamClosed,
        clientAbortController.signal
      );

      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders?.();

      let emittedText = false;

      for await (const chunk of stream) {
        if (streamClosed) {
          break;
        }
        const text = chunk.text;
        if (text) {
          emittedText = true;
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      if (!streamClosed) {
        if (!emittedText) {
          res.write(
            `data: ${JSON.stringify({
              code: "EMPTY_RESPONSE",
              error: "No response was returned. Please try rephrasing your question or try again.",
            })}\n\n`
          );
        } else {
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        }
        res.end();
      }
    } catch (err) {
      if (streamClosed || (err instanceof Error && err.message === "CLIENT_CLOSED")) {
        return;
      }
      const formatted = formatApiError(err);
      console.error("Gemini chat error:", err);

      if (!res.headersSent) {
        res.status(formatted.status).json({
          code: formatted.code,
          error: formatted.message,
        });
      } else if (!streamClosed) {
        res.write(`data: ${JSON.stringify({ error: formatted.message, code: formatted.code })}\n\n`);
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === "true" ? false : { server: httpServer },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(
        express.static(distPath, {
          setHeaders: (res, filePath) => {
            if (filePath.endsWith("sw.js")) {
              res.setHeader("Cache-Control", "no-cache");
            } else if (filePath.endsWith(".webmanifest")) {
              res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
            }
          },
        })
      );
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`KATHU AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
