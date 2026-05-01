# Amazon Price Tracker

עוקב אחרי מחירי מוצרים באמאזון ושולח התראה כשיש ירידת מחיר.

## התקנה

```bash
cd amazon_price_tracker
pip install -r requirements.txt
```

## הגדרת התראות

```bash
cp config.yaml.example config.yaml
# ערוך את config.yaml עם פרטי האימייל / Telegram שלך
```

### Gmail
1. הפעל [2-Step Verification](https://myaccount.google.com/security)
2. צור [App Password](https://myaccount.google.com/apppasswords) עבור "Mail"
3. הכנס את הסיסמה ב-`config.yaml`

### Telegram
1. שוחח עם `@BotFather` → `/newbot` → קבל Token
2. שלח הודעה לבוט שלך
3. בקר ב-`https://api.telegram.org/bot<TOKEN>/getUpdates` → קבל את ה-`chat_id`

## שימוש

```bash
# הוספת מוצר לעקיבה (סף ברירת מחדל: ירידה של 10%)
python tracker.py add "https://www.amazon.com/dp/B0XXXXXXXX"

# הוספה עם סף מותאם אישית (ירידה של 15%)
python tracker.py add "https://www.amazon.com/dp/B0XXXXXXXX" --threshold 15

# הצגת כל המוצרים
python tracker.py list

# בדיקה ידנית אחת
python tracker.py check

# הפעלת scheduler (ברירת מחדל: כל שעה)
python tracker.py run

# כל 30 דקות
python tracker.py run --interval 30

# היסטוריית מחירים למוצר מספר 3
python tracker.py history 3

# הסרת מוצר
python tracker.py remove 3
```

## הרצה אוטומטית עם cron

```bash
# ערוך את ה-crontab:
crontab -e

# הוסף שורה — בדיקה כל שעה:
0 * * * * cd /path/to/amazon_price_tracker && python tracker.py check >> /var/log/price_tracker.log 2>&1
```

## מבנה הפרויקט

```
amazon_price_tracker/
├── tracker.py          # CLI ראשי
├── scraper.py          # שליפת מחיר מאמאזון
├── database.py         # SQLite — היסטוריית מחירים
├── notifier.py         # שליחת התראות (Email / Telegram)
├── config.yaml.example # תבנית הגדרות
├── requirements.txt
└── prices.db           # נוצר אוטומטית בהרצה ראשונה
```

## הערות

- אמאזון חוסמת סקרייפינג באופן אקטיבי — אם מחזירה CAPTCHA הסקרייפר ינסה שוב אוטומטית עד 3 פעמים.
- מומלץ לא להגדיר מרווח קצר מ-30 דקות כדי להימנע מחסימה.
