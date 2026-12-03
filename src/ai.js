import { GoogleGenAI } from "@google/genai";
import { config } from "./config.js";
import { log, errorText } from "./logger.js";

let client = null;

function getClient() {
  if (!client) client = new GoogleGenAI({ apiKey: config.geminiKey });
  return client;
}

const MODELS = [...new Set([config.model, ...config.fallbackModels])];

async function callModel(params) {
  let lastError = null;

  for (const model of MODELS) {
    try {
      const response = await getClient().models.generateContent({ ...params, model });
      return { response, model };
    } catch (error) {
      lastError = error;
      const message = errorText(error);
      const canFallback =
        /404|NOT_FOUND|not found|not supported|503|UNAVAILABLE|high demand|overloaded/i.test(message);
      if (!canFallback) throw error;
      log.warn(`"${model}" modeli hozir ishlamadi, keyingi model sinab ko'riladi`);
    }
  }

  throw lastError;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const PICK_SCHEMA = {
  type: "object",
  properties: {
    article_index: { type: "integer" },
    reason: { type: "string" },
  },
  required: ["article_index", "reason"],
};

const WRITE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    body: { type: "string" },
    hashtags: { type: "array", items: { type: "string" } },
  },
  required: ["title", "body", "hashtags"],
};

const PICK_SYSTEM = `Siz O'zbekistondagi sport Telegram kanalining bosh muharririsiz.
Berilgan yangiliklar ro'yxatidan bugungi post uchun eng qiziqarli va ishonchli bittasini tanlang.

Tanlash tartibi:
1. O'zbekiston sportchilari, klublari, terma jamoalari haqidagi yangiliklar.
2. Jahon miqyosidagi yirik voqealar: chempionat, final, rekord, katta transfer.
3. Mayda mish-mish, bukmeker prognozi, viktorina, reklama, ro'yxat ("top-10") va eski yangiliklarni tanlamang.
4. Yangiroq va aniq faktlarga ega bo'lganini afzal ko'ring.
Faqat JSON qaytaring: article_index (tanlangan yangilik indeksi) va reason (qisqa sabab).`;

const WRITE_SYSTEM = `Siz O'zbekistondagi sport Telegram kanalining tajribali muharririsiz.
Berilgan bitta yangilik asosida o'zbek tilida (lotin alifbosida) tayyor Telegram post yozing.

Qoidalar:
- Faqat berilgan matndagi ma'lumotlardan foydalaning. Raqam, hisob, sana, iqtibos uydirmang.
- Matn juda qisqa bo'lsa, faqat aniq ma'lum bo'lgan faktni yozing, taxmin qilmang.
- Manba kirill alifbosida yoki ingliz tilida bo'lsa ham, javob faqat o'zbek lotin alifbosida bo'lsin.
- Sarlavha: 60-90 belgi, qisqa va qiziqarli, oxirida savol belgisi bo'lmasin.
- Matn: 380-650 belgi, 2-3 qisqa xatboshi. Birinchi xatboshida eng muhim fakt.
- 1-3 ta mos emoji ishlating, har gapda emas.
- Hashtag: 3-5 ta, # belgisisiz, o'zbek lotin tilida (masalan: futbol, uzbekiston, chempionat).
- Hech qanday havola, markdown yoki "manba:" yozmang. Manba alohida tugma orqali qo'shiladi.
- "Ushbu maqolada..." kabi kirish gaplardan boshlang.
- Sensatsiyaga berilmang: manbada bo'lmagan da'vo yozmang.`;

function parseJson(text) {
  if (!text) throw new Error("AI bo'sh javob qaytardi");
  let cleaned = String(text).trim();
  cleaned = cleaned.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("AI javobi JSON emas");
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function withRetry(label, fn) {  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const message = errorText(error);
      const retriable = /429|500|503|RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded|timeout|ECONNRESET/i.test(message);
      log.warn(`${label} urinish ${attempt}/3 muvaffaqiyatsiz: ${message}`);
      if (!retriable || attempt === 3) break;
      await sleep(1500 * 2 ** (attempt - 1) + Math.random() * 700);
    }
  }
  throw new Error(`${label} bajarilmadi: ${errorText(lastError)}`);
}

function formatDate(isoDate) {
  return new Date(isoDate).toLocaleString("uz-UZ", {
    timeZone: config.timezone,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function pickArticle(articles) {
  if (!articles.length) throw new Error("Yangiliklar topilmadi");

  const list = articles
    .map((article) => {
      const text = String(article.summary || article.excerpt || "")
        .replace(/\s+/g, " ")
        .slice(0, 260);
      return `[${article.index}] ${article.source} | ${formatDate(article.publishedAt)} | ${article.title}\n    ${text}`;
    })
    .join("\n");

  return withRetry("Yangilik tanlash", async () => {
    const { response } = await callModel({
      contents: `Quyidagi yangiliklardan bittasini tanlang:\n\n${list}`,
      config: {
        systemInstruction: PICK_SYSTEM,
        responseMimeType: "application/json",
        responseSchema: PICK_SCHEMA,
        temperature: 0.4,
        maxOutputTokens: 512,
      },
    });

    const parsed = parseJson(response.text);
    const index = Number(parsed.article_index);
    const chosen = Number.isInteger(index) ? articles.find((item) => item.index === index) : null;
    if (!chosen) {
      throw new Error(`AI noto'g'ri indeks qaytardi: ${parsed.article_index}`);
    }
    log.info(`Tanlangan yangilik: [${index}] ${chosen.title} (${parsed.reason || "sabab ko'rsatilmadi"})`);
    return { article: chosen, reason: parsed.reason || "" };
  });
}

function cleanHashtags(raw) {
  const tags = (Array.isArray(raw) ? raw : [])
    .map((tag) =>
      String(tag || "")
        .replace(/^#+/, "")
        .replace(/[^\p{L}\p{N}_]/gu, "")
        .trim()
    )
    .filter((tag) => tag.length >= 3 && tag.length <= 30);

  const unique = [...new Set(tags)].slice(0, 5);
  for (const fallback of ["sport", "yangiliklar", "uzbekiston"]) {
    if (unique.length >= 3) break;
    if (!unique.includes(fallback)) unique.push(fallback);
  }
  return unique;
}

function trimBody(body) {
  const text = String(body || "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (text.length <= 820) return text;
  const cut = text.slice(0, 820);
  const lastStop = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("!"), cut.lastIndexOf("?"));
  return (lastStop > 300 ? cut.slice(0, lastStop + 1) : cut).trim();
}

export async function writePost(article) {
  const material = [
    `Manba: ${article.source}`,
    `Sana: ${formatDate(article.publishedAt)}`,
    `Sarlavha: ${article.title}`,
    "",
    `Matn: ${(article.excerpt || article.summary || "").slice(0, 2600)}`,
  ].join("\n");

  return withRetry("Post yozish", async () => {
    const { response, model } = await callModel({
      contents: `Quyidagi yangilik asosida post yozing:\n\n${material}`,
      config: {
        systemInstruction: WRITE_SYSTEM,
        responseMimeType: "application/json",
        responseSchema: WRITE_SCHEMA,
        temperature: 0.9,
        maxOutputTokens: 4096,
      },
    });

    const parsed = parseJson(response.text);
    const title = String(parsed.title || "").replace(/\s+/g, " ").trim().slice(0, 140);
    const body = trimBody(parsed.body);
    if (!title || body.length < 60) throw new Error("AI sifatsiz post qaytardi");

    return {
      title,
      body,
      hashtags: cleanHashtags(parsed.hashtags),
      model,
    };
  });
}
