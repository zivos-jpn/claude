import sqlite3
import contextlib
from datetime import datetime
from pathlib import Path


DB_PATH = Path(__file__).parent / "prices.db"


@contextlib.contextmanager
def _conn():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    try:
        yield con
        con.commit()
    finally:
        con.close()


def init_db():
    with _conn() as con:
        con.executescript("""
            CREATE TABLE IF NOT EXISTS products (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                url         TEXT    NOT NULL UNIQUE,
                asin        TEXT,
                name        TEXT,
                threshold   REAL    NOT NULL DEFAULT 10.0,
                added_at    TEXT    NOT NULL
            );

            CREATE TABLE IF NOT EXISTS price_history (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
                price       REAL    NOT NULL,
                currency    TEXT    NOT NULL DEFAULT 'ILS',
                recorded_at TEXT    NOT NULL
            );
        """)


def add_product(url: str, asin: str, name: str, threshold: float) -> int:
    with _conn() as con:
        cur = con.execute(
            "INSERT OR IGNORE INTO products (url, asin, name, threshold, added_at) VALUES (?,?,?,?,?)",
            (url, asin, name, threshold, datetime.utcnow().isoformat()),
        )
        if cur.lastrowid == 0:
            row = con.execute("SELECT id FROM products WHERE url=?", (url,)).fetchone()
            return row["id"]
        return cur.lastrowid


def remove_product(product_id: int):
    with _conn() as con:
        con.execute("DELETE FROM products WHERE id=?", (product_id,))


def list_products() -> list[dict]:
    with _conn() as con:
        rows = con.execute("""
            SELECT p.*, ph.price AS last_price, ph.recorded_at AS last_checked
            FROM products p
            LEFT JOIN price_history ph ON ph.id = (
                SELECT id FROM price_history
                WHERE product_id = p.id
                ORDER BY recorded_at DESC LIMIT 1
            )
            ORDER BY p.id
        """).fetchall()
        return [dict(r) for r in rows]


def record_price(product_id: int, price: float, currency: str = "ILS"):
    with _conn() as con:
        con.execute(
            "INSERT INTO price_history (product_id, price, currency, recorded_at) VALUES (?,?,?,?)",
            (product_id, price, currency, datetime.utcnow().isoformat()),
        )


def get_previous_price(product_id: int) -> float | None:
    """Returns the price recorded before the most recent entry."""
    with _conn() as con:
        rows = con.execute(
            "SELECT price FROM price_history WHERE product_id=? ORDER BY recorded_at DESC LIMIT 2",
            (product_id,),
        ).fetchall()
        if len(rows) < 2:
            return None
        return rows[1]["price"]


def get_lowest_price(product_id: int) -> float | None:
    with _conn() as con:
        row = con.execute(
            "SELECT MIN(price) AS low FROM price_history WHERE product_id=?",
            (product_id,),
        ).fetchone()
        return row["low"]


def get_price_history(product_id: int, limit: int = 30) -> list[dict]:
    with _conn() as con:
        rows = con.execute(
            "SELECT price, currency, recorded_at FROM price_history "
            "WHERE product_id=? ORDER BY recorded_at DESC LIMIT ?",
            (product_id, limit),
        ).fetchall()
        return [dict(r) for r in rows]
