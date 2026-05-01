"""
Amazon product scraper.

Amazon actively fights scrapers, so we rotate User-Agent strings and
mimic a real browser as closely as possible with Accept/Accept-Language
headers.  Even so, Amazon may return a CAPTCHA page — the scraper
detects this and raises ScraperError so the caller can retry later.
"""

import re
import time
import random
import logging
from dataclasses import dataclass

import requests
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

ASIN_RE = re.compile(r"/(?:dp|gp/product)/([A-Z0-9]{10})")

_USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4_1) AppleWebKit/605.1.15 "
    "(KHTML, like Gecko) Version/17.4.1 Safari/605.1.15",
]


class ScraperError(Exception):
    pass


@dataclass
class ProductInfo:
    asin: str
    name: str
    price: float
    currency: str


def _headers() -> dict:
    return {
        "User-Agent": random.choice(_USER_AGENTS),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,he;q=0.8",
        "Accept-Encoding": "gzip, deflate, br",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        "Cache-Control": "max-age=0",
    }


def _extract_asin(url: str) -> str:
    m = ASIN_RE.search(url)
    if not m:
        raise ScraperError(f"Could not extract ASIN from URL: {url}")
    return m.group(1)


def _parse_price(soup: BeautifulSoup) -> tuple[float, str]:
    """Try several CSS selectors Amazon uses for the price."""
    currency = "USD"

    # Detect currency symbol
    symbol_tag = soup.select_one(".a-price-symbol")
    if symbol_tag:
        sym = symbol_tag.get_text(strip=True)
        currency = {"$": "USD", "€": "EUR", "£": "GBP", "₪": "ILS"}.get(sym, sym)

    # Primary selector (most product pages)
    whole = soup.select_one(".a-price .a-price-whole")
    fraction = soup.select_one(".a-price .a-price-fraction")
    if whole:
        raw = whole.get_text(strip=True).replace(",", "").rstrip(".")
        frac = fraction.get_text(strip=True) if fraction else "00"
        return float(f"{raw}.{frac}"), currency

    # Sale price
    sale = soup.select_one("#priceblock_saleprice, #priceblock_ourprice, #priceblock_dealprice")
    if sale:
        text = sale.get_text(strip=True)
        price = float(re.sub(r"[^\d.]", "", text.replace(",", ".")))
        return price, currency

    # Kindle / digital price
    kindle = soup.select_one(".kindle-price .a-color-price")
    if kindle:
        text = kindle.get_text(strip=True)
        price = float(re.sub(r"[^\d.]", "", text.replace(",", ".")))
        return price, currency

    raise ScraperError("Could not find price on page")


def _parse_name(soup: BeautifulSoup) -> str:
    title = soup.select_one("#productTitle")
    if title:
        return title.get_text(strip=True)
    og = soup.find("meta", property="og:title")
    if og:
        return og.get("content", "").strip()
    return "Unknown product"


def fetch_product(url: str, retries: int = 3) -> ProductInfo:
    """Fetch product name and current price from an Amazon product URL."""
    asin = _extract_asin(url)

    session = requests.Session()
    last_error: Exception = ScraperError("No attempts made")

    for attempt in range(1, retries + 1):
        try:
            resp = session.get(url, headers=_headers(), timeout=15, allow_redirects=True)
            resp.raise_for_status()
        except requests.RequestException as e:
            last_error = ScraperError(f"HTTP error: {e}")
            time.sleep(2 ** attempt)
            continue

        soup = BeautifulSoup(resp.text, "lxml")

        # Detect CAPTCHA / bot-check page
        if soup.select_one("form[action='/errors/validateCaptcha']") or "Robot Check" in resp.text:
            last_error = ScraperError("Amazon returned CAPTCHA — try again later")
            time.sleep(5 * attempt)
            continue

        try:
            price, currency = _parse_price(soup)
        except ScraperError as e:
            last_error = e
            logger.debug("Price parse failed on attempt %d: %s", attempt, e)
            time.sleep(2 ** attempt)
            continue

        name = _parse_name(soup)
        return ProductInfo(asin=asin, name=name, price=price, currency=currency)

    raise last_error
