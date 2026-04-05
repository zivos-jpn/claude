# 🎬 Instagram Reel Creator עם כתוביות עברית

יוצר Reel אנכי (1080×1920) מתיקייה של סרטונים, עם כתוביות עברית מתורגמות ומסונכרנות לדיבור.

---

## דרישות מוקדמות

### 1. Node.js
הורד מ-https://nodejs.org (גרסה 18+)

### 2. ffmpeg
הורד מ-https://ffmpeg.org/download.html
ודא שהפקודה `ffmpeg` זמינה ב-terminal.

**Windows:** הורד, חלץ, והוסף את תיקיית `bin` ל-PATH.

### 3. OpenAI API Key
צור מפתח ב-https://platform.openai.com/api-keys

---

## הגדרה ראשונית

פתח terminal בתיקיית הפרויקט והרץ:

```bash
npm install
```

---

## שימוש

### שלב 1 – הגדר את מפתח OpenAI

**Windows (CMD):**
```cmd
set OPENAI_API_KEY=sk-your-key-here
```

**Windows (PowerShell):**
```powershell
$env:OPENAI_API_KEY = "sk-your-key-here"
```

**Mac/Linux:**
```bash
export OPENAI_API_KEY=sk-your-key-here
```

---

### שלב 2 – עבד את הסרטונים

```bash
node scripts/prepare.js "C:\Users\Ziv\OneDrive\שולחן העבודה\תיקיה חדשה (3)"
```

הסקריפט יבצע:
- ✂️ בחירת קטעים טובים (60-120 שניות סה"כ)
- 📐 המרה לפורמט אנכי 1080×1920
- 🎙️ תמלול האודיו עם OpenAI Whisper
- 🇮🇱 תרגום לעברית עם GPT-4o-mini
- 💾 שמירת הכל ב-`src/videoData.json`

---

### שלב 3 – תצוגה מקדימה (אופציונלי)

```bash
npm run start
```

פתח את הדפדפן ב-http://localhost:3000 לתצוגה מקדימה.

---

### שלב 4 – ייצוא הסרטון הסופי

```bash
npm run build
```

הסרטון יישמר ב-`out/reel.mp4` (1080×1920, מוכן לאינסטגרם).

---

## מבנה הפרויקט

```
├── scripts/
│   └── prepare.js         <- סקריפט עיבוד הסרטונים
├── src/
│   ├── index.ts           <- נקודת כניסה Remotion
│   ├── Root.tsx           <- רישום הקומפוזיציה
│   ├── Reel.tsx           <- קומפוזיציה ראשית
│   ├── VideoClip.tsx      <- קליפ בודד + כתוביות
│   ├── SubtitleDisplay.tsx <- רנדר כתוביות עברית
│   ├── types.ts           <- TypeScript types
│   └── videoData.json     <- נוצר אוטומטית על-ידי prepare.js
├── public/
│   └── clips/             <- קליפים מעובדים (נוצרים אוטומטית)
└── out/
    └── reel.mp4           <- הסרטון הסופי (לאחר build)
```

---

## פתרון בעיות

| שגיאה | פתרון |
|-------|--------|
| `ffmpeg not found` | הוסף ffmpeg ל-PATH |
| `Missing OPENAI_API_KEY` | הגדר את משתנה הסביבה |
| `No video files found` | ודא שהנתיב נכון ויש קבצי .mp4/.mov |
| שגיאת תמלול | ודא שיש קרדיט ב-OpenAI |
