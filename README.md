# 🏆 Sport Post Bot

Telegram kanalingiz uchun **avtomatik sport yangiliklari boti**.

Bot har kuni o'zi:

1. O'zbek va jahon sport saytlaridan yangi maqolalarni yig'adi;
2. Google Gemini yordamida eng qiziqarlisini tanlaydi;
3. Maqolani o'qib, o'zbek tilida chiroyli post yozadi;
4. Rasm va "Manba" tugmasi bilan kanalga joylaydi.

Kodni bilish shart emas — hammasi tayyor. Faqat token va kalitlarni qo'yasiz.

---

## 📋 Talablar

- Windows kompyuter (yoki Node.js 20+ o'rnatilgan istalgan server)
- Telegram bot tokeni
- Google Gemini API kaliti
- Telegram kanal (bot kanalga **admin** bo'lishi shart)

Bu kompyuterda Node.js allaqachon o'rnatilgan, qo'shimcha hech narsa kerak emas.

---

## 1-qadam. Telegram bot yaratish

1. Telegram'da **@BotFather** ga yozing.
2. `/newbot` buyrug'ini yuboring.
3. Botga nom bering (masalan: `Sport Post Bot`).
4. Username bering, oxiri `bot` bilan tugasin (masalan: `mening_sport_post_bot`).
5. BotFather sizga shunday token beradi:

```
7123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Shu tokenni saqlab qo'ying — u `TELEGRAM_BOT_TOKEN` bo'ladi.

---

## 2-qadam. Gemini API kaliti olish

1. Brauzerda oching: **https://aistudio.google.com/apikey**
2. Google akkauntingiz bilan kiring.
3. **Create API key** tugmasini bosing.
4. Kalitni nusxalang (`AIza...` bilan boshlanadi).

Bu `GEMINI_API_KEY` bo'ladi.

> Gemini'ning bepul limiti kuniga 3 ta post uchun yetarli.

---

## 3-qadam. Kanal tayyorlash

1. Telegram'da yangi **kanal** yarating (yoki mavjudidan foydalaning).
2. Kanal sozlamalari → **Administrators** → **Add Administrator**.
3. Botingizni qidirib qo'shing.
4. Huquqlardan **Post messages** (xabar joylash) ni yoqing.
5. Kanal username'ini eslab qoling (masalan `@mening_sport_kanal`).

> Kanal maxfiy bo'lsa username o'rniga `-100...` ko'rinishidagi ID ishlatiladi.
> ID ni bilish uchun kanaldagi istalgan postni @username_to_id_bot ga forward qiling.

---

## 4-qadam. Sozlamalarni to'ldirish

### Eng oson yo'l — sozlash oynasi

1. `sport-post-bot` papkasidagi **`sozlash.bat`** faylini ikki marta bosing.
2. Oyna navbat bilan so'raydi:
   - Telegram bot tokeni;
   - kanal username yoki ID;
   - sizning Telegram ID ingiz (bo'sh qoldirsa ham bo'ladi);
   - Gemini API kaliti;
   - post vaqtlari.
3. Har bir javobdan keyin **Enter** bosing. Oxirida "Botni ishga tushiraymi?" desa — **h** yozing.

Sozlash tugagach qora oyna ochiladi va bot ishlay boshlaydi.

### Qo'lda yozish (xohlasangiz)

`.env` faylini Notepad bilan oching va quyidagi qatorlarni to'ldiring:

```env
TELEGRAM_BOT_TOKEN=7123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
GEMINI_API_KEY=AIzaSy...
ADMIN_ID=123456789
CHANNEL_ID=@mening_sport_kanal
POST_TIMES=09:00,14:00,19:00
TIMEZONE=Asia/Tashkent
GEMINI_MODEL=gemini-3.5-flash-lite
NEWS_MAX_AGE_HOURS=36
```

- `TELEGRAM_BOT_TOKEN` — BotFather bergan token.
- `CHANNEL_ID` — kanal username (`@kanal`) yoki `-100...` ID.
- `ADMIN_ID` — sizning shaxsiy ID ingiz (botga `/start` yozganda ko'rsatadi).
- `GEMINI_API_KEY` — Google AI Studio kaliti.

`ADMIN_ID` va `CHANNEL_ID` ni keyinroq ham qo'shish mumkin.
Faylni saqlang (`Ctrl+S`) va yoping.

---

## 5-qadam. Botni ishga tushirish

`run.bat` ni yana ikki marta bosing.

Konsolda shunga o'xshash yozuv chiqishi kerak:

```
[2026-12-03 09:00:00] INFO Bot ishga tushdi: @mening_sport_post_bot
[2026-12-03 09:00:00] INFO Jadval yoqildi: 09:00, 14:00, 19:00 (Asia/Tashkent)
```

Endi Telegram'da botingizga o'ting va **/start** yozing.
Bot sizga Telegram ID raqamingizni ko'rsatadi.

---

## 6-qadam. Admin va kanalni ulash

1. Botdan olgan ID raqamni `.env` faylidagi `ADMIN_ID=` qatoriga yozing:

```env
ADMIN_ID=123456789
```

2. Botni to'xtating (konsolda `Ctrl+C`) va `run.bat` bilan qayta ishga tushiring.
3. Botga **/channel @mening_sport_kanal** deb yozing.

Bot javob beradi: `✅ Kanal sozlandi`.

4. **/preview** yuboring — post faqat sizga ko'rinadi, kanalga chiqmaydi.
5. Yoqsa, **/post** yuboring — post kanalga joylanadi.

Tayyor! Endi bot har kuni `POST_TIMES` dagi vaqtlarda o'zi post joylaydi.

---

## 🎛 Buyruqlar

| Buyruq | Vazifasi |
|---|---|
| `/post` | Hozir darhol post joylash |
| `/preview` | Postni sinov uchun faqat o'zingizga ko'rsatish |
| `/status` | Holat, jadval, keyingi postlar, statistika |
| `/last` | Oxirgi joylangan post |
| `/news` | Topilgan yangiliklar ro'yxati (tekshirish uchun) |
| `/pause` | Avto-postni to'xtatish |
| `/resume` | Avto-postni qayta yoqish |
| `/channel @kanal` | Kanalni o'zgartirish |
| `/times 09:00,14:00,19:00` | Jadvalni o'zgartirish |
| `/id` | Telegram ID raqamingiz |
| `/help` | Yordam |

Faqat `ADMIN_ID` dagi odam buyruqlarni boshqara oladi.

---

## ⚙️ Sozlamalar (`.env`)

| Nomi | Tavsif | Standart |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | BotFather bergan token | — |
| `GEMINI_API_KEY` | Google AI Studio kaliti | — |
| `ADMIN_ID` | Bot egasining Telegram ID si | — |
| `CHANNEL_ID` | Kanal username yoki ID | bo'sh |
| `POST_TIMES` | Post vaqtlari (vergul bilan) | `09:00,14:00,19:00` |
| `TIMEZONE` | Vaqt mintaqasi | `Asia/Tashkent` |
| `GEMINI_MODEL` | Gemini modeli | `gemini-3.5-flash-lite` |
| `NEWS_MAX_AGE_HOURS` | Necha soatdan yangi yangilik olinadi | `36` |

Qo'shimcha RSS manba qo'shish (ixtiyoriy):

```env
NEWS_EXTRA_FEEDS=Sayt nomi|https://sayt.uz/rss, Boshqa sayt|https://boshqa.uz/feed
```

---

## 🔄 24/7 ishlashi uchun

### Variant A: Kompyuter yoniq tursa

`run.bat` oynasini yopmang. Bot o'zi qayta ishga tushadi, agar xato bo'lsa.

### Variant B: Windows Task Scheduler (avtomatik)

1. `Win + R` → `taskschd.msc` → Enter.
2. **Create Task** (chapda).
3. **General** bo'limida nom yozing: `Sport Post Bot`.
4. **Triggers** → **New** → **Begin the task: At startup** (yoki `At log on`) → OK.
5. **Actions** → **New** → **Start a program**:
   - Program: `wscript.exe`
   - Arguments: `"C:\Users\user\Documents\Проект по умолчанию\sport-post-bot\start-hidden.vbs"`
6. **Conditions** → `Start the task only if the computer is on AC power` belgisini olib tashlang.
7. **Settings** → `If the task fails, restart every: 1 minute` ni yoqing.
8. OK. Endi kompyuter yoqilganda bot fonda ishlaydi.

> `start-hidden.vbs` botni ko'rinmas oynada ishga tushiradi. Loglar `data/bot.log` faylida bo'ladi.

### Variant C: VPS / bulut (eng ishonchli)

Kompyuteringiz o'chib qolsa ham postlar chiqishi kerak bo'lsa, arzon VPS yoki Railway/Render kabi xizmatdan foydalaning:

- Node.js 20+ o'rnatasiz;
- papkani yuklaysiz;
- `npm install` va `node src/index.js` ni ishga tushirasiz;
- `.env` faylini serverda yaratasiz.

Bot long polling ishlatadi, shuning uchun domen yoki HTTPS kerak emas.

---

## 🛠 Muammolar va yechimlar

| Muammo | Sabab / yechim |
|---|---|
| `TELEGRAM_BOT_TOKEN formati noto'g'ri` | Tokenni to'liq nusxalaganini tekshiring |
| `401 Unauthorized` | Token eskirgan — BotFather'dan yangisini oling |
| `403 Forbidden: bot is not a member` | Botni kanalga admin qilib qo'shing |
| `bot was blocked by the user` | Botni blokdan chiqaring |
| `Kanal sozlanmagan` | `/channel @kanalusername` yuboring |
| Post chiqmayapti | `/status` → jadval va pauza holatini tekshiring |
| `429 RESOURCE_EXHAUSTED` | Gemini limiti tugagan — birozdan keyin o'zi qayta urinadi |
| Yangilik topilmayapti | Internetni tekshiring; `/news` bilan manbalarni ko'ring |
| Bot javob bermayapti | Konsolda xatolik bor-yo'qligini ko'ring; `data/bot.log` ni oching |

---

## 🔒 Xavfsizlik

- `.env` faylini hech kimga yubormang — unda bot va API kalitlari bor.
- `.env` `.gitignore` ga qo'shilgan, tasodifan GitHub'ga chiqmaydi.
- Agar token yoki kalit oshkor bo'lsa: BotFather'da `/revoke`, Google'da kalitni o'chirib yangisini oling.
- `ADMIN_ID` ni hech qachon bo'sh qoldirmang — aks holda istalgan odam botni boshqarishi mumkin emas, lekin ID ni bilgan odam boshqaradi.

---

## 🧩 Qanday ishlaydi

```
RSS manbalar → yangiliklar → Gemini tanlaydi → maqola o'qiladi
      → Gemini o'zbekcha post yozadi → kanalga rasm + manba bilan joylanadi
```

- Manbalar: **sports.uz**, **Daryo.uz** (sport bo'limi), **BBC Sport** va qo'shimcha RSS'lar.
- Takroriy postlar bo'lmasligi uchun har bir yangilik URL'i va sarlavhasi `data/state.json` da saqlanadi.
- Post matni 1024 belgidan oshsa, avtomatik qisqartiriladi.
- Rasm topilmasa, post oddiy matn sifatida yuboriladi.

---

## 📁 Fayllar

```
sport-post-bot/
├─ sozlash.bat           ← token va kalitlarni kiritish (eng oson)
├─ setup.ps1             ← sozlash oynasining kodi
├─ run.bat              ← botni ishga tushirish
├─ start-hidden.vbs     ← fonda (ko'rinmas) ishga tushirish
├─ .env                 ← sizning maxfiy sozlamalaringiz
├─ .env.example         ← namuna
├─ data/
│  ├─ state.json        ← joylangan postlar tarixi
│  └─ bot.log           ← loglar
└─ src/
   ├─ index.js          ← asosiy ishga tushirish
   ├─ bot.js            ← Telegram buyruqlari
   ├─ pipeline.js       ← post tayyorlash jarayoni
   ├─ news.js           ← RSS yangiliklar
   ├─ reader.js         ← maqola matnini o'qish
   ├─ ai.js             ← Gemini bilan tanlash va yozish
   ├─ poster.js         ← postni formatlash va yuborish
   ├─ scheduler.js      ← kunlik jadval
   └─ store.js          ← sozlamalar va tarix
```

---

## ✅ Tezkor tekshiruv

```bash
npm run selftest   # yangiliklar va maqola o'qishni tekshiradi (Gemini'siz)
npm run feeds      # RSS manbalardan namunalar
```

Savol bo'lsa, botga `/help` yozing yoki shu loyihani yaratgan yordamchiga murojaat qiling.

---

## ☁️ Kompyuter o'chsa ham ishlaydigan qilish (24/7, bulut, BEPUL)

Oddiy `run.bat` faqat kompyuter yoniq bo'lsa ishlaydi. Doimiy ishlash uchun botni
**Render.com** (bepul) + **GitHub** (bepul) ga ko'chiramiz. Kompyuteringizni o'chirishingiz mumkin.

### Kerakli narsa
1. Bepul **GitHub** akkaunt: https://github.com/signup
2. Bepul **Render** akkaunt: https://dashboard.render.com (GitHub orqali kirishingiz mumkin)
3. Tokenlar tayyor: `TELEGRAM_BOT_TOKEN`, `GEMINI_API_KEY`, `ADMIN_ID`, `CHANNEL_ID`

### 1-qadam. GitHub token (PAT) oling
https://github.com/settings/tokens/new?scopes=repo,workflow&description=sport-bot
→ **Generate token** → `repo` va `workflow` belgilangan ekan → **Generate token** → nusxalang.

### 2-qadam. Repo yarating va fayllarni yuklang
Shu kompyuterda (Node o'rnatilgan bo'lsa) bir martalik buyruq:

```
$env:GITHUB_TOKEN="nusxalangan_token"
node scripts/publish-github.js
```

Bu `sport-post-bot` repo yaratadi va fayllarni yuklaydi. Git kerak emas.

### 3-qadam. Render'da deploy qiling
1. https://dashboard.render.com → **New +** → **Blueprint**.
2. GitHub'ni ulang (bitta marta **Authorize** bosing) va `sport-post-bot` repo'ni tanlang.
3. Render `render.yaml` ni o'qiydi va 4 ta sirli qiymatni so'raydi — to'ldiring:
   - `TELEGRAM_BOT_TOKEN`
   - `GEMINI_API_KEY`
   - `ADMIN_ID`
   - `CHANNEL_ID`
4. **Apply** bosing. Deploy ~2-3 daqiqada tayyor bo'ladi.
5. Xizmat manzilini nusxalang: `https://sport-post-bot-xxxx.onrender.com`.

### 4-qadam. Keep-alive (bepul tarifda uxlamaslik uchun)
Render bepul xizmati 15 daqiqa bo'sh tursa uxlaydi. Repodagi `.github/workflows/ping.yml`
har 5 daqiqada ping yuboradi.

1. GitHub repo → **Settings** → **Secrets and variables** → **Actions** → **Variables**.
2. **New repository variable**: nomi `RENDER_URL`, qiymati `https://sport-post-bot-xxxx.onrender.com`.
3. **Actions** bo'limida `keep-alive-ping` workflowni yoqing.

### Tekshirish
- `https://sport-post-bot-xxxx.onrender.com/health` → `{"ok":true,...}` bo'lishi kerak.
- Telegramda botga `/start`, keyin `/status`.

> ⚠️ `.env` faylni repo'ga yuklamang. Tokenlar faqat Render Dashboard → **Environment** da turadi.

> Bepul Render tarifida disk doimiy emas; server qayta ishga tushsa post tarixi (`data/state.json`)
> tozalanishi mumkin — kamdan-kam dublikat post sodir bo'lishi mumkin. Barqarorlik uchun
> keep-alive'ni yoqib turing.
