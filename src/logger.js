import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";

const logFile = path.join(config.dataDir, "bot.log");
const MAX_LOG_SIZE = 2 * 1024 * 1024;

function timestamp() {
  return new Date().toLocaleString("sv-SE", { timeZone: config.timezone });
}

function write(level, message) {
  const line = `[${timestamp()}] ${level} ${message}`;
  if (level === "ERROR") console.error(line);
  else if (level === "WARN") console.warn(line);
  else console.log(line);

  try {
    if (fs.existsSync(logFile) && fs.statSync(logFile).size > MAX_LOG_SIZE) {
      fs.renameSync(logFile, logFile + ".old");
    }
    fs.appendFileSync(logFile, line + "\n", "utf8");
  } catch {
    // Log faylga yozilmasa ham bot ishlashda davom etadi
  }
}

export const log = {
  info: (message) => write("INFO", message),
  warn: (message) => write("WARN", message),
  error: (message) => write("ERROR", message),
};

export function errorText(error) {
  if (!error) return "Noma'lum xatolik";
  if (typeof error === "string") return error;
  return error.message || String(error);
}
