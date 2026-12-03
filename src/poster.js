import { InlineKeyboard } from "grammy";
import { config } from "./config.js";
import { log, errorText } from "./logger.js";

export function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function buildPostText(draft) {
  const tags = (draft.hashtags || []).map((tag) => `#${tag}`).join(" ");
  return `<b>${escapeHtml(draft.title)}</b>\n\n${escapeHtml(draft.body)}${tags ? `\n\n${escapeHtml(tags)}` : ""}`;
}

function fitCaption(draft) {
  let body = draft.body;
  let text = buildPostText({ ...draft, body });

  while (text.length > config.maxCaptionLength - 4 && body.length > 120) {
    body = body.slice(0, Math.floor(body.length * 0.92));
    const lastStop = Math.max(body.lastIndexOf("."), body.lastIndexOf("!"), body.lastIndexOf("?"));
    if (lastStop > 100) body = body.slice(0, lastStop + 1);
    text = buildPostText({ ...draft, body });
  }

  return text;
}

function sourceKeyboard(article) {
  if (!article?.url) return undefined;
  const label = `📎 Manba: ${article.source || "sayt"}`.slice(0, 60);
  try {
    return new InlineKeyboard().url(label, article.url);
  } catch {
    return undefined;
  }
}

export async function publishPost(api, chatId, draft, article) {
  const text = fitCaption(draft);
  const reply_markup = sourceKeyboard(article);
  const baseOptions = { parse_mode: "HTML", reply_markup };

  if (article?.image) {
    try {
      return await api.sendPhoto(chatId, article.image, {
        ...baseOptions,
        caption: text,
      });
    } catch (error) {
      log.warn(`Rasm bilan yuborilmadi, matn sifatida yuboriladi: ${errorText(error)}`);
    }
  }

  return api.sendMessage(chatId, text, {
    ...baseOptions,
    link_preview_options: { is_disabled: false, prefer_large_media: true },
  });
}
