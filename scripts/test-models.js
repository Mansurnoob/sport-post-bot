import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const key = process.env.GEMINI_API_KEY || "";
const ai = new GoogleGenAI({ apiKey: key });

const candidates = [
  "gemini-2.5-flash",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
];

for (const model of candidates) {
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
    const finish = response.candidates?.[0]?.finishReason || "?";
    console.log(`✅ ${model} — finish=${finish}, text=${JSON.stringify(String(response.text || "").trim().slice(0, 60))}`);
  } catch (error) {
    const message = String(error.message || error);
    console.log(`❌ ${model} — ${message.slice(0, 160)}`);
  }
}
