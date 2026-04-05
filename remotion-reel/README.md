# Remotion Reel Editor – 9:16

עורך ריל אוטומטי מבוסס Remotion עם:
- ✂️ גזירת קטעים שקטים (על ידי הגדרת `srcStart` ו-`duration` לכל קטע)
- 🔍 זום-אין אנימטיבי על קטעי דיבור
- 🇮🇱 כתוביות בעברית עם פונט Rubik ואנימציית slide-up
- 🌌 אנימציות B-roll עתידניות בין חלקי הסרטון
- 🎵 מוזיקת רקע עדינה
- ✨ מסך סיום עם אפקט זוהר ופייד-אין

## מבנה תיקיות

```
remotion-reel/
├── public/
│   ├── input.mp4      ← הסרטון שלך (העתק לכאן)
│   └── music.mp3      ← מוזיקת רקע (אופציונלי)
├── src/
│   ├── index.ts
│   ├── Root.tsx        ← עריכה ראשית: הגדרת קטעים + כתוביות
│   ├── types.ts
│   └── components/
│       ├── VideoClip.tsx   ← קטעי וידאו + זום
│       ├── Subtitles.tsx   ← כתוביות עברית מונפשות
│       ├── BRoll.tsx       ← אנימציות B-roll עתידניות
│       └── EndScreen.tsx   ← מסך סיום עם גלואו
└── out/
    └── reel.mp4        ← הפלט (נוצר אחרי render)
```

## התקנה והפעלה

```bash
# 1. העתק את הסרטון שלך
cp ~/Desktop/פרויקט\ ריל/*.mp4 public/input.mp4

# 2. התקן תלויות
npm install

# 3. פתח את ה-Studio לתצוגה מקדימה
npm start

# 4. רנדר את הסרטון הסופי
npm run render
```

## כיצד לערוך את הסרטון

פתח `src/Root.tsx` ועדכן את `DEFAULT_SEGMENTS`:

```ts
const DEFAULT_SEGMENTS = [
  {
    srcStart: 2.5,     // שניה 2.5 בוידאו המקורי
    duration: 6.0,     // 6 שניות של דיבור
    zoomIn: true,      // זום אין בזמן הדיבור
    subtitles: [
      { text: "הטקסט שלי", startFrame: 0, durationFrames: 50 },
    ],
  },
  null,               // B-roll אנימציה (30 פריימים = 1 שניה)
  {
    srcStart: 12.0,
    duration: 5.0,
    zoomIn: true,
    subtitles: [...],
  },
];
```

### כללים:
- `null` בין קטעים = B-roll אנימציה עתידנית (1 שניה)
- `srcStart` = זמן התחלה בשניות בוידאו המקורי
- `duration` = משך הקטע בשניות
- `zoomIn: true` = זום-אין אנימטיבי על הקטע
- כתוביות: `startFrame` הוא יחסי לתחילת הקטע (0 = תחילת קטע)

## פרמטרים שימושיים

| פרמטר | ברירת מחדל | תיאור |
|---|---|---|
| `musicVolume` | `0.15` | עוצמת מוזיקת הרקע (0–1) |
| `BROLL_DURATION_FRAMES` | `30` | משך B-roll בפריימים |
| `END_SCREEN_FRAMES` | `60` | משך מסך הסיום בפריימים |
| `zoomScale` | `1.15` | מקדם הזום |

## פורמט

- **רזולוציה:** 1080×1920 (9:16 ריל)
- **FPS:** 30
- **קודק פלט:** H.264 (MP4)
