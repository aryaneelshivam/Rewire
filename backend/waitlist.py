"""
The pilot waitlist: people who'd like to test Rewire early, signed up from the landing page without an account.

Kept in one JSON file beside the rest of the data (backend/data/waitlist.json, or the hosted volume). Signing up
again with the same email updates that entry rather than adding another. Admins read it from /api/admin/waitlist.
Nothing else is stored: no IP address, no tracking.
"""
import json
import re
import threading
import time
from collections import deque

import runs

EMAIL = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,190}\.[A-Za-z]{2,24}$")
ROLES = {"creator": "Creator", "brand": "Brand or marketing team", "agency": "Agency", "other": "Something else"}
MEDIA = {"video": "Video", "audio": "Audio", "both": "Video and audio"}
LIMITS = {"name": 80, "company": 120, "note": 600}

_lock = threading.Lock()
_recent: deque = deque()          # timestamps of recent sign-ups, for a site-wide rate limit
RATE = (30, 600)                  # at most 30 sign-ups every 10 minutes, from everyone together


class Invalid(ValueError):
    pass


def _path():
    return runs.DATA_DIR / "waitlist.json"


def _read() -> list:
    try:
        return json.loads(_path().read_text())
    except (FileNotFoundError, ValueError):
        return []


def _write(entries: list):
    path = _path()
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(entries, indent=1, ensure_ascii=False))
    tmp.replace(path)


def _clean(text, limit: int) -> str:
    return re.sub(r"\s+", " ", str(text or "")).strip()[:limit]


def add(email: str, name: str = "", company: str = "", role: str = "", media: str = "", note: str = "") -> bool:
    """Adds someone to the waitlist, or updates them if they're already on it. Returns True if they were new.
    Raises Invalid for a bad email, and RuntimeError when sign-ups are coming in too fast."""
    email = _clean(email, 254).lower()
    if not EMAIL.match(email):
        raise Invalid("That email doesn't look right.")
    entry = {
        "email": email,
        "name": _clean(name, LIMITS["name"]),
        "company": _clean(company, LIMITS["company"]),
        "role": ROLES.get(role, ""),
        "media": MEDIA.get(media, ""),
        "note": _clean(note, LIMITS["note"]),
    }
    now = time.time()
    with _lock:
        while _recent and now - _recent[0] > RATE[1]:
            _recent.popleft()
        if len(_recent) >= RATE[0]:
            raise RuntimeError("Lots of people are signing up right now. Try again in a few minutes.")
        _recent.append(now)
        entries = _read()
        old = next((e for e in entries if e["email"] == email), None)
        if old:
            old.update({k: v for k, v in entry.items() if v}, updated=now)
        else:
            entries.append({**entry, "joined": now})
        _write(entries)
    return old is None


def everyone() -> list:
    with _lock:
        return sorted(_read(), key=lambda e: e.get("joined", 0))
