"""
Notification backends: email (SMTP) and Telegram bot.

Configure via environment variables or config.yaml.  Both channels are
optional — whichever is configured will be used; both can be active at once.
"""

import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Email
# ---------------------------------------------------------------------------

def send_email(
    *,
    smtp_host: str,
    smtp_port: int,
    smtp_user: str,
    smtp_password: str,
    recipient: str,
    subject: str,
    body_html: str,
    use_tls: bool = True,
):
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = smtp_user
    msg["To"] = recipient
    msg.attach(MIMEText(body_html, "html", "utf-8"))

    try:
        if use_tls:
            with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15) as server:
                server.login(smtp_user, smtp_password)
                server.sendmail(smtp_user, recipient, msg.as_string())
        else:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                server.starttls()
                server.login(smtp_user, smtp_password)
                server.sendmail(smtp_user, recipient, msg.as_string())
        logger.info("Email sent to %s", recipient)
    except smtplib.SMTPException as e:
        logger.error("Failed to send email: %s", e)
        raise


# ---------------------------------------------------------------------------
# Telegram
# ---------------------------------------------------------------------------

def send_telegram(*, bot_token: str, chat_id: str, message: str):
    """Send a message via Telegram Bot API (plain requests, no extra deps)."""
    import requests  # local import — only needed for Telegram

    url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
    payload = {"chat_id": chat_id, "text": message, "parse_mode": "HTML"}
    try:
        resp = requests.post(url, json=payload, timeout=10)
        resp.raise_for_status()
        logger.info("Telegram message sent to chat %s", chat_id)
    except requests.RequestException as e:
        logger.error("Failed to send Telegram message: %s", e)
        raise


# ---------------------------------------------------------------------------
# High-level helper
# ---------------------------------------------------------------------------

def notify_price_drop(
    *,
    product_name: str,
    product_url: str,
    old_price: float,
    new_price: float,
    currency: str,
    drop_pct: float,
    lowest_ever: Optional[float],
    config: dict,
):
    """Send all configured notifications for a price drop."""
    sym = {"USD": "$", "EUR": "€", "GBP": "£", "ILS": "₪"}.get(currency, currency)
    lowest_note = (
        f" — <b>lowest ever!</b>" if lowest_ever is not None and new_price <= lowest_ever
        else ""
    )

    html_body = f"""
<html><body>
<h2>🎉 Price drop on Amazon{lowest_note}</h2>
<p><b>{product_name}</b></p>
<p>
  Old price: <s>{sym}{old_price:,.2f}</s><br>
  New price: <b style="color:green">{sym}{new_price:,.2f}</b><br>
  Drop: <b>{drop_pct:.1f}%</b>
</p>
<p><a href="{product_url}">View on Amazon →</a></p>
</body></html>
"""

    plain_text = (
        f"🎉 Price drop on Amazon{lowest_note.replace('<b>', '').replace('</b>', '')}\n\n"
        f"{product_name}\n"
        f"Old: {sym}{old_price:,.2f}  →  New: {sym}{new_price:,.2f}  ({drop_pct:.1f}% off)\n"
        f"{product_url}"
    )

    email_cfg = config.get("email", {})
    if email_cfg.get("enabled"):
        try:
            send_email(
                smtp_host=email_cfg["smtp_host"],
                smtp_port=int(email_cfg.get("smtp_port", 465)),
                smtp_user=email_cfg["smtp_user"],
                smtp_password=email_cfg["smtp_password"],
                recipient=email_cfg["recipient"],
                subject=f"[Amazon Tracker] {drop_pct:.0f}% drop — {product_name[:60]}",
                body_html=html_body,
                use_tls=email_cfg.get("use_tls", True),
            )
        except Exception:
            pass  # logged inside send_email

    tg_cfg = config.get("telegram", {})
    if tg_cfg.get("enabled"):
        try:
            send_telegram(
                bot_token=tg_cfg["bot_token"],
                chat_id=str(tg_cfg["chat_id"]),
                message=plain_text,
            )
        except Exception:
            pass  # logged inside send_telegram
