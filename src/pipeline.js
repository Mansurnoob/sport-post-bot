import { store } from "./store.js";
import { fetchCandidates } from "./news.js";
import { pickArticle, writePost } from "./ai.js";
import { readArticle } from "./reader.js";
import { publishPost } from "./poster.js";
import { log } from "./logger.js";

let busy = false;

export function isBusy() {
  return busy;
}

export async function createPost({ bot, chatId, dryRun = false }) {
  if (busy) {
    throw new Error("Hozir oldingi post tayyorlanmoqda. 10-20 soniyadan keyin urinib ko'ring.");
  }

  busy = true;
  try {
    const articles = await fetchCandidates();
    const fresh = articles.filter((article) => !store.isPosted(article.url, article.titleKey));
    log.info(`Yangiliklar: ${articles.length} ta topildi, ${fresh.length} ta yangi`);

    if (fresh.length === 0) {
      throw new Error("Yangi (takrorlanmagan) sport yangiligi topilmadi. Keyinroq urinib ko'ring.");
    }

    const { article } = await pickArticle(fresh);

    const details = await readArticle(article.url);
    if (details) {
      article.excerpt = details.excerpt || article.excerpt;
      article.image = details.image || article.image;
    }

    const draft = await writePost(article);
    const sent = await publishPost(bot.api, chatId, draft, article);

    if (!dryRun) {
      store.markPosted(article, draft, sent.message_id);
      log.info(`Post joylandi: "${draft.title}" (${article.source})`);
    } else {
      log.info(`Sinov posti tayyorlandi: "${draft.title}" (${article.source})`);
    }

    return { article, draft, sent, dryRun };
  } finally {
    busy = false;
  }
}

export async function autoPost(bot) {
  const settings = store.getSettings();
  if (settings.paused) {
    log.info("Avto-post pauza holatida, o'tkazib yuborildi");
    return null;
  }
  if (!settings.channel) {
    log.warn("Kanal sozlanmagan, avto-post o'tkazib yuborildi");
    return null;
  }
  return createPost({ bot, chatId: settings.channel });
}
