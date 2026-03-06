import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "f1game.db")


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS scores (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL CHECK(length(name) <= 35),
                team TEXT NOT NULL,
                level INTEGER NOT NULL,
                time_ms INTEGER NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_scores_level
            ON scores(level, time_ms)
        """)
        conn.commit()


def get_leaderboard(level: int, limit: int = 20):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT name, team, level, time_ms, created_at FROM scores "
            "WHERE level = ? ORDER BY time_ms ASC LIMIT ?",
            (level, limit)
        ).fetchall()
    return [dict(r) for r in rows]


def insert_score(name: str, team: str, level: int, time_ms: int) -> int:
    """Insert score and return rank (1-based position)."""
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO scores (name, team, level, time_ms) VALUES (?, ?, ?, ?)",
            (name, team, level, time_ms)
        )
        conn.commit()
        rank = conn.execute(
            "SELECT COUNT(*) FROM scores WHERE level = ? AND time_ms <= ?",
            (level, time_ms)
        ).fetchone()[0]
    return rank
