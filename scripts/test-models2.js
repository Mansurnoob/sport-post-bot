import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const key = process.env.GEMINI_API_KEY || "";

async function tryModel(model, options = {}) {
  const ai = new GoogleGenAI({ apiKey: key, ...options });
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: "Javobni faqat JSON ko'rinishida ber: {\"answer\":\"OK\"}",
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "object",
            properties: { answer: { type: "string" } },
            required: ["answer"],
          },
          maxOutputTokens: 1024,
        },
      });
      const text = String(response.text || "").trim();
      console.log(`✅ ${model} — ${JSON.stringify(text.slice(0, 40))}`);
      return true;
    } catch (error) {
      const message = String(error.message || error);
      const temporary = /503|high demand|UNAVAILABLE/i.test(message);
      if (temporary && attempt === 1) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        continue;
      }
      const short = message.replace(/^.*?message":"/, "").replace(/".*$/, "").slice(0, 120);
      console.log(`❌ ${model} — ${short}`);
      return false;
    }
  }
  return false;
}

const models = [
  "gemini-3.8-flash",
  "gemini-3.7-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-omni-1.2-flash",
];

for (const model of models) {
  await tryModel(model);
}

console.log("\n--- v1beta: gemini-flash-latest ---");
await tryModel("gemini-flash-latest", { httpOptions: { apiVersion: "v1beta" } });
