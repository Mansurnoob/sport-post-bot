import { config, validateConfig } from "./config.js";
import { log, errorText } from "./logger.js";
import { store } from "./store.js";
import { createBot } from "./bot.js";
import { Scheduler } from "./scheduler.js";
import { autoPost } from "./pipeline.js";
import { startHealthServer } from "./health.js";

async function main() {
  validateConfig();

  const healthServer = startHealthServer();

  const schedulerRef = { current: null };
  const bot = createBot(schedulerRef);

  await bot.init();
  log.info(`Bot ishga tushdi: @${bot.botInfo.username}`);

  if (config.adminId === null) {
    log.warn("ADMIN_ID sozlanmagan. Botga /id yozib, ID ni .env fayliga qo'shing.");
  }

  const settings = store.getSettings();
  if (settings.channel) {
    try {
      const chat = await bot.api.getChat(settings.channel);
      const me = await bot.api.getChatMember(chat.id, bot.botInfo.id);
      const isAdminThere = me.status === "administrator" || me.status === "creator";
      log.info(
        `Kanal: ${chat.title || settings.channel}${isAdminThere ? "" : " — ⚠️ bot admin emas!"}`
      );
      if (!isAdminThere) {
        log.warn("Bot kanalda admin emas. Kanal sozlamalarida admin qiling.");
      }
    } catch (error) {
      log.warn(`Kanal tekshirilmadi (${settings.channel}): ${errorText(error)}`);
    }
  } else {
    log.warn("Kanal sozlanmagan. /channel @kanalusername buyrug'i bilan sozlang.");
  }

  const scheduler = new Scheduler({
    onPost: async (time) => {
      log.info(`Rejalashtirilgan post boshlandi (${time})`);
      const result = await autoPost(bot);
      if (result) {
        log.info(`Rejalashtirilgan post tugadi (${time}): "${result.draft.title}"`);
      }
    },
    onError: async (error, time) => {
      if (!config.adminId) return;
      try {
        await bot.api.sendMessage(
          config.adminId,
          `❌ ${time} dagi avto-post joylanmadi:\n\n${errorText(error)}`
        );
      } catch {
        // admin ham javob bermasa, logda qoladi
      }
    },
  });

  schedulerRef.current = scheduler;
  scheduler.start(settings.times);

  await bot.api
    .setMyCommands([
      { command: "post", description: "Hozir darhol post joylash" },
      { command: "preview", description: "Postni sinov uchun ko'rish" },
      { command: "status", description: "Holat va keyingi postlar" },
      { command: "last", description: "Oxirgi joylangan post" },
      { command: "news", description: "Topilgan yangiliklar" },
      { command: "pause", description: "Avto-postni to'xtatish" },
      { command: "resume", description: "Avto-postni yoqish" },
      { command: "channel", description: "Kanalni sozlash" },
      { command: "times", description: "Jadvalni o'zgartirish" },
      { command: "help", description: "Yordam" },
    ])
    .catch((error) => log.warn(`Buyruqlar ro'yxati o'rnatilmadi: ${errorText(error)}`));

  let stopping = false;
  async function shutdown(signal) {
    if (stopping) return;
    stopping = true;
    log.info(`${signal} — bot to'xtatilmoqda...`);
    scheduler.stop();
    try {
      await bot.stop();
    } catch {
      // ignore
    }
    if (healthServer) {
      await new Promise((resolve) => healthServer.close(() => resolve()));
    }
    process.exit(0);
  }

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));

  process.on("unhandledRejection", (reason) => {
    log.error(`unhandledRejection: ${errorText(reason)}`);
  });

  await bot.start({
    drop_pending_updates: true,
    onStart: (info) => log.info(`Polling boshlandi: @${info.username}`),
  });
}

main().catch((error) => {
  console.error("\n" + errorText(error) + "\n");
  log.error(`Ishga tushirishda xatolik: ${errorText(error)}`);
  process.exit(1);
});
