import "dotenv/config";
import fs from "node:fs";
import path from "node:path";

const rootDir = path.resolve(import.meta.dirname, "..");

function env(name, fallback = "") {
  const value = process.env[name];
  if (value === undefined || value === null || value.trim() === "") return fallback;
  return value.trim();
}

export function parseTimes(raw) {
  const result = [];
  for (const part of String(raw).split(",")) {
    const value = part.trim();
    if (!value) continue;
    const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value);
    if (!match) {
      throw new Error(`Noto'g'ri vaqt: "${value}". Namuna: 09:00,14:00,19:00`);
    }
    result.push(`${String(match[1]).padStart(2, "0")}:${match[2]}`);
  }
  if (result.length === 0) throw new Error("POST_TIMES bo'sh bo'lishi mumkin emas");
  return [...new Set(result)].sort();
}

function checkTimezone(tz) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz }).format(new Date());
    return tz;
  } catch {
    throw new Error(`Noto'g'ri TIMEZONE: "${tz}". Namuna: Asia/Tashkent`);
  }
}

export const config = {
  rootDir,
  dataDir: path.join(rootDir, "data"),
  token: env("TELEGRAM_BOT_TOKEN"),
  geminiKey: env("GEMINI_API_KEY"),
  adminId: env("ADMIN_ID") ? Number(env("ADMIN_ID")) : null,
  channelId: env("CHANNEL_ID"),
  times: parseTimes(env("POST_TIMES", "09:00,14:00,19:00")),
  timezone: checkTimezone(env("TIMEZONE", "Asia/Tashkent")),
  model: env("GEMINI_MODEL", "gemini-3.5-flash-lite"),
  fallbackModels: env("GEMINI_FALLBACK_MODELS", "gemini-3.1-flash-lite")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean),
  maxAgeHours: Math.max(1, Number(env("NEWS_MAX_AGE_HOURS", "36")) || 36),
  maxCaptionLength: 1024,
};

export function ensureDataDir() {
  fs.mkdirSync(config.dataDir, { recursive: true });
}

export function validateConfig() {
  const problems = [];
  if (!config.token) {
    problems.push("TELEGRAM_BOT_TOKEN kiritilmagan");
  } else if (!/^\d+:[\w-]{20,}$/.test(config.token)) {
    problems.push("TELEGRAM_BOT_TOKEN formati noto'g'ri (BotFather bergan tokenni to'liq qo'ying)");
  }
  if (!config.geminiKey) problems.push("GEMINI_API_KEY kiritilmagan");
  if (config.adminId !== null && !Number.isFinite(config.adminId)) {
    problems.push("ADMIN_ID raqam bo'lishi kerak");
  }
  if (problems.length > 0) {
    throw new Error(
      "Sozlamalarda xatolik:\n  - " + problems.join("\n  - ") +
      "\n\n.env faylini to'ldiring (.env.example dan namuna oling)."
    );
  }
}
