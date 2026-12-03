import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const token = process.env.TELEGRAM_BOT_TOKEN || "";
const channel = process.env.CHANNEL_ID || "";
const geminiKey = process.env.GEMINI_API_KEY || "";
const adminId = process.env.ADMIN_ID || "";
const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const checkUpdates = process.argv.includes("--updates");

function mask(value) {
  if (!value) return "(bo'sh)";
  return value.slice(0, 6) + "..." + value.slice(-4);
}

console.log("=== SOZLAMALAR ===");
console.log("Token:", mask(token));
console.log("Kanal:", channel || "(bo'sh)");
console.log("Admin ID:", adminId || "(bo'sh)");
console.log("Gemini kaliti:", mask(geminiKey));
console.log("Model:", model);

let ok = true;
let botId = null;

console.log("\n=== TELEGRAM ===");
try {
  const response = await fetch(`https://api.telegram.org/bot${token}/getMe`);
  const data = await response.json();
  if (data.ok) {
    botId = data.result.id;
    console.log(`✅ Token ishlaydi: @${data.result.username} (${data.result.first_name})`);
  } else {
    ok = false;
    console.log(`❌ Token xatosi: ${data.description}`);
  }
} catch (error) {
  ok = false;
  console.log(`❌ Telegram bilan aloqa yo'q: ${error.message}`);
}

if (botId && channel) {
  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/getChat?chat_id=${encodeURIComponent(channel)}`
    );
    const data = await response.json();
    if (data.ok) {
      console.log(`✅ Kanal topildi: ${data.result.title} (${data.result.type})`);
      const memberResponse = await fetch(
        `https://api.telegram.org/bot${token}/getChatMember?chat_id=${encodeURIComponent(channel)}&user_id=${botId}`
      );
      const member = await memberResponse.json();
      if (member.ok) {
        const status = member.result.status;
        const canPost = member.result.can_post_messages !== false;
        if (status === "administrator" || status === "creator") {
          console.log(`✅ Bot kanalda admin (${status})`);
          if (!canPost) {
            ok = false;
            console.log("❌ Botda 'Post messages' huquqi yo'q");
          }
        } else {
          ok = false;
          console.log(`❌ Bot kanalda admin emas (holat: ${status})`);
        }
      }
    } else {
      ok = false;
      console.log(`❌ Kanal topilmadi: ${data.description}`);
    }
  } catch (error) {
    ok = false;
    console.log(`❌ Kanal tekshiruvi xatosi: ${error.message}`);
  }
}

console.log("\n=== GEMINI ===");
try {
  const ai = new GoogleGenAI({ apiKey: geminiKey });
  const response = await ai.models.generateContent({
    model,
    contents: "Reply with exactly one word: OK",
    config: { maxOutputTokens: 512 },
  });
  console.log(`✅ Gemini ishlaydi. Javob: ${JSON.stringify(String(response.text || "").trim().slice(0, 40))}`);
} catch (error) {
  ok = false;
  console.log(`❌ Gemini xatosi: ${error.message || error}`);
}

console.log("\n=== FOYDALANUVCHI ID ===");
if (!checkUpdates) {
  console.log("O'tkazib yuborildi (bot ishlayotganda getUpdates to'qnashuv beradi).");
  console.log("Kerak bo'lsa: node scripts/check-setup.js --updates");
} else {
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
    const data = await response.json();
    if (data.ok && data.result.length > 0) {
      const users = new Map();
      for (const update of data.result) {
        const from = update.message?.from || update.my_chat_member?.from;
        if (from) users.set(from.id, from.username ? `@${from.username}` : from.first_name);
      }
      if (users.size > 0) {
        for (const [id, name] of users) console.log(`• ${id} — ${name}`);
      } else {
        console.log("Hozircha shaxsiy xabar yo'q.");
      }
    } else {
      console.log("Hozircha botga xabar yuborilmagan.");
    }
  } catch (error) {
    console.log(`Tekshirilmadi: ${error.message}`);
  }
}

console.log(`\n=== NATIJA: ${ok ? "TAYYOR ✅" : "XATOLIK BOR ❌"} ===`);
process.exit(ok ? 0 : 1);
