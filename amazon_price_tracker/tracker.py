#!/usr/bin/env python3
"""
Amazon Price Tracker — CLI

Commands
--------
  add URL [--threshold N]   Track a new product URL
  remove ID                 Stop tracking a product
  list                      Show all tracked products and current prices
  check                     Fetch current prices and send notifications
  run [--interval N]        Scheduler: run check every N minutes (default 60)
  history ID                Show price history for a product
"""

import logging
import os
import sys
import time
from pathlib import Path

import click
import schedule
import yaml

import database as db
import notifier
from scraper import fetch_product, ScraperError

CONFIG_PATH = Path(__file__).parent / "config.yaml"

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger(__name__)


def load_config() -> dict:
    if CONFIG_PATH.exists():
        with open(CONFIG_PATH) as f:
            return yaml.safe_load(f) or {}
    return {}


def _fmt_price(price, currency="USD") -> str:
    if price is None:
        return "—"
    sym = {"USD": "$", "EUR": "€", "GBP": "£", "ILS": "₪"}.get(currency, currency + " ")
    return f"{sym}{price:,.2f}"


# ---------------------------------------------------------------------------
# Core logic
# ---------------------------------------------------------------------------

def run_check(config: dict):
    """Fetch current prices for all tracked products and notify on drops."""
    products = db.list_products()
    if not products:
        logger.info("No products tracked yet. Use `tracker add <url>` to add one.")
        return

    for product in products:
        url = product["url"]
        pid = product["id"]
        threshold = product["threshold"]

        logger.info("Checking: %s", product.get("name") or url)
        try:
            info = fetch_product(url)
        except ScraperError as e:
            logger.warning("  ⚠ Scrape failed: %s", e)
            continue

        # Update name/asin if we have better data now
        if info.name and info.name != product.get("name"):
            with db._conn() as con:
                con.execute(
                    "UPDATE products SET name=?, asin=? WHERE id=?",
                    (info.name, info.asin, pid),
                )

        prev_price = db.get_previous_price(pid)
        lowest = db.get_lowest_price(pid)
        db.record_price(pid, info.price, info.currency)

        logger.info(
            "  %s  (was %s)",
            _fmt_price(info.price, info.currency),
            _fmt_price(prev_price, info.currency) if prev_price else "first record",
        )

        if prev_price is None:
            continue  # first ever record — nothing to compare

        if info.price < prev_price:
            drop_pct = (prev_price - info.price) / prev_price * 100
            if drop_pct >= threshold:
                logger.info("  🎉 DROP %.1f%% >= threshold %.1f%% — notifying!", drop_pct, threshold)
                notifier.notify_price_drop(
                    product_name=info.name,
                    product_url=url,
                    old_price=prev_price,
                    new_price=info.price,
                    currency=info.currency,
                    drop_pct=drop_pct,
                    lowest_ever=lowest,
                    config=config,
                )
            else:
                logger.info("  ↓ Drop %.1f%% below threshold %.1f%% — no alert.", drop_pct, threshold)
        else:
            logger.info("  → No drop.")


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

@click.group()
def cli():
    db.init_db()


@cli.command()
@click.argument("url")
@click.option("--threshold", "-t", default=10.0, show_default=True,
              help="Minimum % drop that triggers a notification")
def add(url: str, threshold: float):
    """Start tracking an Amazon product URL."""
    click.echo(f"Fetching product info for {url} …")
    try:
        info = fetch_product(url)
    except ScraperError as e:
        click.echo(f"Error: {e}", err=True)
        sys.exit(1)

    pid = db.add_product(url, info.asin, info.name, threshold)
    db.record_price(pid, info.price, info.currency)

    click.echo(
        f"✔  Added [{pid}] {info.name}\n"
        f"   Current price : {_fmt_price(info.price, info.currency)}\n"
        f"   Alert threshold: {threshold}% drop"
    )


@cli.command()
@click.argument("product_id", type=int)
def remove(product_id: int):
    """Stop tracking a product by its ID."""
    db.remove_product(product_id)
    click.echo(f"✔  Removed product {product_id}")


@cli.command("list")
def list_products():
    """Show all tracked products."""
    products = db.list_products()
    if not products:
        click.echo("No products tracked. Use `tracker add <url>` to start.")
        return

    click.echo(f"{'ID':>4}  {'Price':>10}  {'Threshold':>10}  Name")
    click.echo("-" * 70)
    for p in products:
        price_str = _fmt_price(p["last_price"]) if p["last_price"] else "not yet"
        click.echo(
            f"{p['id']:>4}  {price_str:>10}  {p['threshold']:>9.0f}%  {p['name'] or p['url'][:50]}"
        )


@cli.command()
def check():
    """Fetch current prices and send notifications for qualifying drops."""
    config = load_config()
    run_check(config)


@cli.command()
@click.option("--interval", "-i", default=60, show_default=True,
              help="Check interval in minutes")
def run(interval: int):
    """Run the price checker on a schedule (every N minutes)."""
    config = load_config()
    click.echo(f"Starting scheduler — checking every {interval} minute(s). Press Ctrl+C to stop.")
    run_check(config)  # immediate first run
    schedule.every(interval).minutes.do(run_check, config=config)
    try:
        while True:
            schedule.run_pending()
            time.sleep(30)
    except KeyboardInterrupt:
        click.echo("\nStopped.")


@cli.command()
@click.argument("product_id", type=int)
@click.option("--limit", "-n", default=20, show_default=True, help="Number of records to show")
def history(product_id: int, limit: int):
    """Show price history for a product."""
    rows = db.get_price_history(product_id, limit)
    if not rows:
        click.echo(f"No price history for product {product_id}.")
        return

    click.echo(f"{'Date/Time (UTC)':>22}  {'Price':>10}")
    click.echo("-" * 36)
    for r in rows:
        click.echo(f"{r['recorded_at'][:19]:>22}  {_fmt_price(r['price'], r['currency']):>10}")


if __name__ == "__main__":
    cli()
