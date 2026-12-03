import Parser from "rss-parser";
import { config } from "./config.js";
import { log, errorText } from "./logger.js";
import { titleKey } from "./store.js";

const parser = new Parser({
  customFields: {
    item: [["media:content", "mediaContent"]],
  },
});

const FEEDS = [
  { name: "sports.uz", url: "https://sports.uz/rss" },
  {
    name: "Daryo",
    url: "https://daryo.uz/rss",
    accept: (item) => (item.categories || []).some((c) => /sport|спорт/i.test(String(c))),
  },
  { name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/rss.xml" },
];

const MAX_CANDIDATES = 18;

function extraFeeds() {
  const raw = (process.env.NEWS_EXTRA_FEEDS || "").trim();
  if (!raw) return [];
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [name, ...rest] = entry.split("|");
      const url = rest.join("|").trim();
      return url ? { name: (name || url).trim(), url } : null;
    })
    .filter(Boolean);
}

function decodeEntities(text) {
  return String(text || "")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export function stripHtml(html) {
  return decodeEntities(
    String(html || "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}

function cleanUrl(url) {
  try {
    const parsed = new URL(url);
    parsed.hash = "";
    for (const key of [...parsed.searchParams.keys()]) {
      if (/^(utm_|at_|fbclid|gclid|ref|source|ns_)/i.test(key)) parsed.searchParams.delete(key);
    }
    return parsed.toString();
  } catch {
    return String(url || "").trim();
  }
}

function itemDate(item) {
  const raw = item.isoDate || item.pubDate || item.date;
  const date = raw ? new Date(raw) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

function itemImage(item) {
  const enclosure = item.enclosure?.url || item.enclosure?.link;
  if (enclosure && /^https?:\/\//i.test(enclosure)) return enclosure;

  const media = item.mediaContent;
  if (media) {
    const list = Array.isArray(media) ? media : [media];
    for (const entry of list) {
      const url = entry?.$?.url || entry?.url;
      if (url) return url;
    }
  }

  const match = String(item.content || "").match(/<img[^>]+src=["']([^"']+)["']/i);
  return match ? decodeEntities(match[1]) : "";
}

async function loadFeedOnce(feed) {
  const response = await fetch(feed.url, {
    headers: {
      "user-agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      accept: "application/rss+xml, application/xml, text/xml, */*",
      "accept-language": "uz,ru;q=0.9,en;q=0.8",
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const xml = await response.text();
  const parsed = await parser.parseString(xml);
  return parsed.items || [];
}

async function loadFeed(feed) {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const items = await loadFeedOnce(feed);
      log.info(`RSS ${feed.name}: ${items.length} ta yangilik`);
      return items.map((item) => ({ item, feed }));
    } catch (error) {
      if (attempt === 2) {
        log.warn(`RSS ${feed.name} olinmadi: ${errorText(error)}`);
        return [];
      }
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }
  return [];
}

export async function fetchCandidates() {
  const feeds = [...FEEDS, ...extraFeeds()];
  const results = await Promise.all(feeds.map(loadFeed));
  const now = Date.now();
  const maxAgeMs = config.maxAgeHours * 3600 * 1000;

  const seen = new Set();
  const articles = [];

  for (const { item, feed } of results.flat()) {
    if (feed.accept && !feed.accept(item)) continue;

    const title = decodeEntities(stripHtml(item.title || "")).trim();
    if (!title || title.length < 12) continue;

    const url = cleanUrl(item.link || item.guid || "");
    if (!/^https?:\/\//i.test(url)) continue;

    const date = itemDate(item);
    if (date && now - date.getTime() > maxAgeMs) continue;

    const key = titleKey(title);
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const fullText = stripHtml(item.content || "");
    const summary = stripHtml(item.contentSnippet || item.summary || "");
    const excerpt = fullText.length > summary.length ? fullText : summary;

    articles.push({
      title,
      url,
      titleKey: key,
      source: feed.name,
      publishedAt: (date || new Date()).toISOString(),
      summary: summary.slice(0, 600),
      excerpt: excerpt.slice(0, 3000),
      image: itemImage(item),
    });
  }

  articles.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

  return articles
    .slice(0, MAX_CANDIDATES)
    .map((article, index) => ({ ...article, index }));
}
