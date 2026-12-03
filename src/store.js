import fs from "node:fs";
import path from "node:path";
import { config, ensureDataDir } from "./config.js";

const stateFile = path.join(config.dataDir, "state.json");
const MAX_POSTED = 1000;

const defaultState = {
  settings: {
    channel: "",
    times: [],
    paused: false,
    adminId: null,
  },
  posted: [],
  lastPost: null,
  stats: { total: 0 },
};

let state = null;

function cloneDefault() {
  return JSON.parse(JSON.stringify(defaultState));
}

function load() {
  if (state) return state;
  ensureDataDir();

  if (fs.existsSync(stateFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(stateFile, "utf8"));
      state = {
        ...cloneDefault(),
        ...parsed,
        settings: { ...defaultState.settings, ...(parsed.settings || {}) },
        stats: { ...defaultState.stats, ...(parsed.stats || {}) },
      };
    } catch {
      state = cloneDefault();
    }
  } else {
    state = cloneDefault();
  }

  if (!Array.isArray(state.posted)) state.posted = [];
  return state;
}

function save() {
  ensureDataDir();
  const tmp = stateFile + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), "utf8");
  fs.renameSync(tmp, stateFile);
}

export function titleKey(title) {
  return String(title || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[‘’ʻʼ`´]/g, "'")
    .replace(/[^a-z0-9\u0400-\u04ff']+/g, " ")
    .trim()
    .slice(0, 90);
}

export const store = {
  getSettings() {
    const s = load().settings;
    return {
      channel: s.channel || config.channelId || "",
      times: Array.isArray(s.times) && s.times.length > 0 ? [...s.times] : [...config.times],
      paused: Boolean(s.paused),
      adminId: config.adminId || s.adminId || null,
    };
  },

  updateSettings(patch) {
    load();
    state.settings = { ...state.settings, ...patch };
    save();
    return this.getSettings();
  },

  isPosted(url, key) {
    const s = load();
    const normalizedUrl = String(url || "").trim();
    const normalizedKey = key || titleKey("");
    return s.posted.some(
      (item) =>
        (normalizedUrl && item.url === normalizedUrl) ||
        (normalizedKey && item.titleKey === normalizedKey)
    );
  },

  markPosted(article, draft, messageId) {
    load();
    state.posted.unshift({
      url: article.url,
      titleKey: article.titleKey || titleKey(article.title),
      title: article.title,
      at: new Date().toISOString(),
      messageId: messageId || null,
    });
    state.posted = state.posted.slice(0, MAX_POSTED);
    state.stats.total = (state.stats.total || 0) + 1;
    state.lastPost = {
      title: draft?.title || article.title,
      url: article.url,
      at: new Date().toISOString(),
    };
    save();
  },

  lastPost() {
    return load().lastPost;
  },

  postsToday() {
    const s = load();
    const day = this.dayKey();
    return s.posted.filter((item) => {
      try {
        return this.dateKey(new Date(item.at)) === day;
      } catch {
        return false;
      }
    }).length;
  },

  totalPosted() {
    return load().stats.total || 0;
  },

  dateKey(date) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: config.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  },

  dayKey() {
    return this.dateKey(new Date());
  },
};
