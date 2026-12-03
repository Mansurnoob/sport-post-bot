import { Bot } from "grammy";
import { config, parseTimes } from "./config.js";
import { store } from "./store.js";
import { createPost, isBusy } from "./pipeline.js";
import { fetchCandidates } from "./news.js";
import { escapeHtml } from "./poster.js";
import { log, errorText } from "./logger.js";

const HELP_TEXT = `🏆 <b>Sport Post Bot</b>

Bot sport yangiliklarini topib, o'zbekcha chiroyli postga aylantirib, kanalga avtomatik joylaydi.

<b>Buyruqlar:</b>
/post — hozir darhol post joylash
/preview — postni kanalga emas, shu chatga ko'rsatish
/status — holat, jadval, keyingi postlar
/last — oxirgi joylangan post
/news — yangilik manbalaridan namunalar
/pause — avto-postni to'xtatish
/resume — avto-postni davom ettirish
/channel @kanal — kanalni o'zgartirish
/times 09:00,14:00,19:00 — jadvalni o'zgartirish
/id — Telegram ID raqamingiz
/help — yordam`;

function getAdminId() {
  return config.adminId || store.getSettings().adminId || null;
}

function isAdmin(ctx) {
  const id = getAdminId();
  return id !== null && ctx.from?.id === Number(id);
}

function fmtDate(date) {
  return new Intl.DateTimeFormat("uz-UZ", {
    timeZone: config.timezone,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function channelLabel(channel) {
  if (!channel) return "sozlanmagan ❌";
  return String(channel).startsWith("@") ? channel : `ID: ${channel}`;
}

async function statusText(scheduler) {
  const settings = store.getSettings();
  const runs = scheduler ? scheduler.nextRuns(3) : [];
  const lines = [
    "📊 <b>Bot holati</b>",
    "",
    `Kanal: ${channelLabel(settings.channel)}`,
    `Jadval: ${settings.times.join(", ")} (${config.timezone})`,
    `Holat: ${settings.paused ? "⏸ pauza" : "▶️ faol"}`,
    `Bugun joylandi: ${store.postsToday()} ta`,
    `Jami joylandi: ${store.totalPosted()} ta`,
    `Model: ${config.model}`,
  ];

  if (runs.length > 0 && !settings.paused) {
    lines.push("", "<b>Keyingi postlar:</b>");
    for (const run of runs) lines.push(`• ${fmtDate(run)}`);
  }

  if (!settings.channel) {
    lines.push("", "⚠️ Kanal sozlanmagan. /channel @kanalusername yozing.");
  }

  return lines.join("\n");
}

async function validateChannel(ctx, input) {
  const chat = await ctx.api.getChat(input);

  if (chat.type !== "channel" && chat.type !== "supergroup") {
    throw new Error("Bu kanal yoki guruh emas. Kanal username yoki -100... ID yuboring.");
  }

  const me = ctx.me;
  const member = await ctx.api.getChatMember(chat.id, me.id);

  if (member.status !== "administrator" && member.status !== "creator") {
    throw new Error(
      "Bot bu kanalda admin emas. Kanal sozlamalari → Administrators → botni qo'shing va \"Post messages\" huquqini bering."
    );
  }

  if (chat.type === "channel" && member.status === "administrator" && member.can_post_messages === false) {
    throw new Error("Botda \"Post messages\" huquqi yo'q. Kanal admin sozlamalarida yoqing.");
  }

  return chat;
}

export function createBot(schedulerRef) {
  const bot = new Bot(config.token);

  bot.use(async (ctx, next) => {
    if (!ctx.from) return next();
    if (ctx.from.is_bot) return;
    return next();
  });

  bot.catch((error) => {
    log.error(`Bot xatosi: ${errorText(error.error || error)}`);
  });

  bot.command("start", async (ctx) => {
    if (ctx.chat.type === "private" && getAdminId() === null) {
      store.updateSettings({ adminId: ctx.from.id });
      log.info(`Birinchi foydalanuvchi admin qilib saqlandi: ${ctx.from.id}`);
      await ctx.replyWithHTML(
        `✅ Siz bot egasi sifatida saqlandingiz.\n\n` +
          `Telegram ID: <code>${ctx.from.id}</code>\n\n` +
          `Endi botni to'liq boshqarishingiz mumkin.\n\n` +
          HELP_TEXT
      );
      return;
    }

    if (isAdmin(ctx)) {
      await ctx.replyWithHTML(HELP_TEXT);
    } else {
      const id = ctx.from.id;
      await ctx.replyWithHTML(
        `Salom! Bu kanal uchun avtomatik sport post boti.\n\n` +
          `Sizning Telegram ID: <code>${id}</code>\n\n` +
          `Bu bot faqat egasi tomonidan boshqariladi.`
      );
    }
  });

  bot.command("help", async (ctx) => {
    if (!isAdmin(ctx)) {
      await ctx.reply("Yordam uchun bot egasiga murojaat qiling.");
      return;
    }
    await ctx.replyWithHTML(HELP_TEXT);
  });

  bot.command("id", async (ctx) => {
    await ctx.reply(
      `Sizning Telegram ID: ${ctx.from.id}\nChat ID: ${ctx.chat.id}`
    );
  });

  bot.command("status", async (ctx) => {
    if (!isAdmin(ctx)) return ctx.reply("⛔ Bu buyruq faqat bot egasi uchun.");
    await ctx.replyWithHTML(await statusText(schedulerRef.current));
  });

  bot.command(["post", "joyla"], async (ctx) => {
    if (!isAdmin(ctx)) return ctx.reply("⛔ Bu buyruq faqat bot egasi uchun.");
    const settings = store.getSettings();
    if (!settings.channel) {
      return ctx.reply("⚠️ Avval kanalni sozlang: /channel @kanalusername");
    }
    if (isBusy()) {
      return ctx.reply("⏳ Hozir oldingi post tayyorlanmoqda, birozdan keyin urinib ko'ring.");
    }

    await ctx.reply("⏳ Yangilik olinmoqda va post tayyorlanmoqda...");
    try {
      const result = await createPost({ bot, chatId: settings.channel });
      await ctx.reply(
        `✅ Post kanalga joylandi!\n\n"${result.draft.title}"\n\nManba: ${result.article.source}`
      );
    } catch (error) {
      await ctx.reply(`❌ Xatolik: ${errorText(error)}`);
    }
  });

  bot.command(["preview", "sinov"], async (ctx) => {
    if (!isAdmin(ctx)) return ctx.reply("⛔ Bu buyruq faqat bot egasi uchun.");
    if (isBusy()) {
      return ctx.reply("⏳ Hozir oldingi post tayyorlanmoqda, birozdan keyin urinib ko'ring.");
    }

    await ctx.reply("⏳ Sinov posti tayyorlanmoqda (kanalga joylanmaydi)...");
    try {
      const result = await createPost({ bot, chatId: ctx.chat.id, dryRun: true });
      await ctx.reply(`ℹ️ Yuqoridagi post — sinov nusxasi. Manba: ${result.article.source}`);
    } catch (error) {
      await ctx.reply(`❌ Xatolik: ${errorText(error)}`);
    }
  });

  bot.command("last", async (ctx) => {
    if (!isAdmin(ctx)) return ctx.reply("⛔ Bu buyruq faqat bot egasi uchun.");
    const last = store.lastPost();
    if (!last) return ctx.reply("Hali birorta post joylanmagan.");

    const lines = [
      "🕘 <b>Oxirgi post</b>",
      "",
      escapeHtml(last.title),
      "",
      `Vaqt: ${fmtDate(new Date(last.at))}`,
    ];
    if (last.url) lines.push(`Manba: ${escapeHtml(last.url)}`);
    await ctx.replyWithHTML(lines.join("\n"));
  });

  bot.command("news", async (ctx) => {
    if (!isAdmin(ctx)) return ctx.reply("⛔ Bu buyruq faqat bot egasi uchun.");
    await ctx.reply("⏳ Yangiliklar yig'ilmoqda...");
    try {
      const articles = await fetchCandidates();
      const fresh = articles.filter((a) => !store.isPosted(a.url, a.titleKey));
      const lines = ["📰 <b>Topilgan yangiliklar</b>", ""];
      for (const article of fresh.slice(0, 8)) {
        lines.push(`• [${escapeHtml(article.source)}] ${escapeHtml(article.title)}`);
      }
      if (fresh.length === 0) lines.push("Yangi yangilik yo'q.");
      await ctx.replyWithHTML(lines.join("\n"));
    } catch (error) {
      await ctx.reply(`❌ Xatolik: ${errorText(error)}`);
    }
  });

  bot.command("pause", async (ctx) => {
    if (!isAdmin(ctx)) return ctx.reply("⛔ Bu buyruq faqat bot egasi uchun.");
    store.updateSettings({ paused: true });
    await ctx.reply("⏸ Avto-post to'xtatildi. Qo'lda /post bilan joylash mumkin.");
  });

  bot.command("resume", async (ctx) => {
    if (!isAdmin(ctx)) return ctx.reply("⛔ Bu buyruq faqat bot egasi uchun.");
    store.updateSettings({ paused: false });
    await ctx.reply("▶️ Avto-post qayta yoqildi.");
  });

  bot.command("channel", async (ctx) => {
    if (!isAdmin(ctx)) return ctx.reply("⛔ Bu buyruq faqat bot egasi uchun.");
    const input = (ctx.match || "").trim();
    if (!input) {
      return ctx.reply(
        "Kanalni sozlash:\n/channel @kanalusername\nyoki\n/channel -1001234567890\n\n" +
          "Avval botni kanalga admin qilib qo'shing."
      );
    }

    await ctx.reply("⏳ Kanal tekshirilmoqda...");
    try {
      const chat = await validateChannel(ctx, input);
      const saved = chat.username ? `@${chat.username}` : String(chat.id);
      store.updateSettings({ channel: saved });
      await ctx.reply(`✅ Kanal sozlandi: ${saved}\nEndi /post bilan sinab ko'ring.`);
    } catch (error) {
      await ctx.reply(`❌ ${errorText(error)}`);
    }
  });

  bot.command("times", async (ctx) => {
    if (!isAdmin(ctx)) return ctx.reply("⛔ Bu buyruq faqat bot egasi uchun.");
    const input = (ctx.match || "").trim();
    if (!input) {
      const current = store.getSettings().times.join(",");
      return ctx.reply(`Hozirgi jadval: ${current}\n\nO'zgartirish: /times 09:00,14:00,19:00`);
    }

    try {
      const times = parseTimes(input);
      store.updateSettings({ times });
      if (schedulerRef.current) schedulerRef.current.start(times);
      await ctx.reply(`✅ Yangi jadval: ${times.join(", ")} (${config.timezone})`);
    } catch (error) {
      await ctx.reply(`❌ ${errorText(error)}`);
    }
  });

  bot.on("message:text", async (ctx) => {
    if (isAdmin(ctx)) {
      await ctx.reply("Buyruqlar ro'yxati uchun /help yozing.");
    } else {
      await ctx.reply("Bu bot faqat egasi tomonidan boshqariladi.");
    }
  });

  return bot;
}
