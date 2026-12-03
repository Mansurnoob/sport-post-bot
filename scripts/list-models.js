import "dotenv/config";

const key = process.env.GEMINI_API_KEY || "";
const versions = ["v1beta", "v1"];

async function listModels(version) {
  const response = await fetch(`https://generativelanguage.googleapis.com/${version}/models?pageSize=200`, {
    headers: { "x-goog-api-key": key },
  });
  const data = await response.json();
  if (!response.ok) {
    return { error: data.error?.message || `HTTP ${response.status}` };
  }
  return { models: data.models || [] };
}

for (const version of versions) {
  const result = await listModels(version);
  console.log(`\n=== ${version} ===`);
  if (result.error) {
    console.log("Xato:", result.error);
    continue;
  }
  const usable = result.models.filter((m) =>
    (m.supportedGenerationMethods || []).includes("generateContent")
  );
  console.log(`Jami model: ${result.models.length}, generateContent: ${usable.length}`);
  for (const model of usable) {
    if (/flash|pro/i.test(model.name)) {
      console.log(`• ${model.name.replace("models/", "")} — ${model.displayName || ""}`);
    }
  }
}
