import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const key = process.env.GEMINI_API_KEY || "";

for (const [model, options] of [
  ["gemini-flash-lite-latest", { httpOptions: { apiVersion: "v1beta" } }],
  ["gemini-3.5-flash-lite", {}],
]) {
  try {
    const ai = new GoogleGenAI({ apiKey: key, ...options });
    const response = await ai.models.generateContent({
      model,
      contents: "Bir so'z bilan javob ber: OK",
      config: { maxOutputTokens: 512 },
    });
    console.log(`✅ ${model} — ${JSON.stringify(String(response.text || "").trim().slice(0, 40))}`);
  } catch (error) {
    console.log(`❌ ${model} — ${String(error.message || error).slice(0, 140)}`);
  }
}
