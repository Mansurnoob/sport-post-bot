import "dotenv/config";

const token = process.env.TELEGRAM_BOT_TOKEN;
const channel = process.env.CHANNEL_ID;

const response = await fetch(`https://api.telegram.org/bot${token}/getChatAdministrators`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ chat_id: channel }),
});
const data = await response.json();

if (!data.ok) {
  console.log("Xato:", data.description);
  process.exit(1);
}

console.log("=== KANAL ADMINLARI ===");
for (const member of data.result) {
  const user = member.user;
  console.log(
    `id=${user.id} | @${user.username || "-"} | ${user.first_name || ""} | bot=${user.is_bot} | ${member.status}`
  );
}
