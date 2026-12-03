import { log } from "./logger.js";

const MAX_TEXT = 2600;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

function stripTags(html) {
  return decodeEntities(String(html || "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function ogImage(html) {
  const patterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
  ];
  for (const pattern of patterns) {
    const match = String(html).match(pattern);
    if (match) return decodeEntities(match[1]);
  }
  return "";
}

function extractText(html) {
  const cleaned = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<(nav|header|footer|aside|form)[\s\S]*?<\/\1>/gi, " ");

  const paragraphs = [...cleaned.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((match) => stripTags(match[1]))
    .filter((text) => text.length >= 45)
    .filter(
      (text) =>
        !/Image source|Image caption|Advertisement|Реклама|Reklama|cookie|obuna bo|subscribe|©|copyright|barcha huquqlar|ЎйинларМусобақалар|Суперлига/i.test(
          text
        )
    )
    .filter((text) => !/^(LIVE|Меню|Menu|Afisha)[\s\-–—:]/i.test(text));

  return paragraphs.join(" ").slice(0, MAX_TEXT);
}

async function fetchPage(url) {
  const response = await fetch(url, {
    headers: {
      "user-agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "accept-language": "uz,ru;q=0.9,en;q=0.8",
      referer: new URL(url).origin + "/",
    },
    signal: AbortSignal.timeout(12000),
    redirect: "follow",
  });

  return response;
}

export async function readArticle(url) {
  if (!/^https?:\/\//i.test(url)) return null;

  try {
    let response = await fetchPage(url);

    if (response.status === 429) {
      log.warn(`Sayt vaqtincha to'sib qo'ydi (429), 7 soniyadan keyin qayta urinamiz`);
      await sleep(7000);
      response = await fetchPage(url);
    }

    if (!response.ok) {
      log.warn(`Maqola ochilmadi (${response.status}): ${url}`);
      return null;
    }

    const type = response.headers.get("content-type") || "";
    if (!/text\/html/i.test(type)) return null;

    const html = (await response.text()).slice(0, 800_000);
    const text = extractText(html);
    if (text.length < 120) return null;

    return { excerpt: text, image: ogImage(html) };
  } catch (error) {
    log.warn(`Maqola o'qilmadi (${url}): ${error.message || error}`);
    return null;
  }
}
