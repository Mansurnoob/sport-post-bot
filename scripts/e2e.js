import "dotenv/config";
import { fetchCandidates } from "../src/news.js";
import { pickArticle, writePost } from "../src/ai.js";
import { readArticle } from "../src/reader.js";
import { buildPostText } from "../src/poster.js";

console.log("1) Yangiliklar yig'ilmoqda...");
const articles = await fetchCandidates();
console.log(`   ${articles.length} ta yangilik topildi\n`);

if (articles.length === 0) {
  console.log("Yangilik topilmadi.");
  process.exit(1);
}

console.log("2) Gemini eng yaxshisini tanlamoqda...");
const { article, reason } = await pickArticle(articles);
console.log(`   Tanlandi: ${article.title}`);
console.log(`   Sabab: ${reason}\n`);

console.log("3) Maqola o'qilmoqda...");
const details = await readArticle(article.url);
if (details) {
  article.excerpt = details.excerpt || article.excerpt;
  article.image = details.image || article.image;
  console.log(`   Matn: ${details.excerpt.length} belgi, rasm: ${details.image ? "bor" : "yo'q"}\n`);
} else {
  console.log("   Maqola ochilmadi, RSS matni ishlatiladi.\n");
}

console.log("4) Gemini post yozmoqda...\n");
const draft = await writePost(article);
const text = buildPostText(draft);

console.log("================ POST ================");
console.log(text);
console.log("=====================================");
console.log(`Model: ${draft.model}`);
console.log(`Sarlavha: ${draft.title.length} belgi`);
console.log(`Matn: ${draft.body.length} belgi`);
console.log(`Hashtag: ${draft.hashtags.join(", ")}`);
console.log(`Telegram uchun uzunlik: ${text.length} belgi (limit 1024)`);
