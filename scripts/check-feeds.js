import { fetchCandidates } from "../src/news.js";
import { config } from "../src/config.js";

const articles = await fetchCandidates();

console.log(`\nVaqt mintaqasi: ${config.timezone}`);
console.log(`Topilgan yangiliklar: ${articles.length}\n`);

for (const article of articles) {
  const date = new Date(article.publishedAt).toLocaleString("uz-UZ", {
    timeZone: config.timezone,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  console.log(`[${article.index}] ${date} | ${article.source}`);
  console.log(`    ${article.title}`);
  console.log(`    ${article.url}`);
  console.log(`    Matn: ${(article.excerpt || "").slice(0, 140)}...`);
  console.log("");
}
