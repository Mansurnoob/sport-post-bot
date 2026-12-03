import { fetchCandidates } from "../src/news.js";
import { readArticle } from "../src/reader.js";
import { buildPostText } from "../src/poster.js";

console.log("1) Yangiliklar yig'ilmoqda...\n");
const articles = await fetchCandidates();
console.log(`Topildi: ${articles.length} ta\n`);

if (articles.length === 0) {
  console.log("Hech qanday yangilik topilmadi. Internetni tekshiring.");
  process.exit(1);
}

const article = articles[0];
console.log(`Eng yangi: [${article.source}] ${article.title}`);
console.log(`URL: ${article.url}\n`);

console.log("2) Maqola matni o'qilmoqda...\n");
const details = await readArticle(article.url);
if (details) {
  console.log(`Matn uzunligi: ${details.excerpt.length} belgi`);
  console.log(`Rasm: ${details.image || "yo'q"}`);
  console.log(`Namuna: ${details.excerpt.slice(0, 300)}...\n`);
} else {
  console.log("Maqola ochilmadi, RSS matni ishlatiladi.\n");
}

console.log("3) Post ko'rinishi (namuna):\n");
console.log(
  buildPostText({
    title: "Sinov sarlavhasi: bot to'g'ri ishlayapti",
    body: "Bu sinov matni. Agar siz buni ko'ryapsiz, demak yangiliklar va formatlash qismi ishlayapti. Gemini kaliti qo'shilgach, bu yerda haqiqiy sport yangiligi bo'ladi.",
    hashtags: ["sport", "sinov", "uzbekiston"],
  })
);

console.log("\nTayyor.");
