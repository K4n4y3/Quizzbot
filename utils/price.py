from __future__ import annotations

import re

# Сайты пишут цену как угодно: "3500 ₸", "3 500KZT/ЧЕЛ", "3 000тңг/чел",
# "Вход от 3 000 ₸ с человека". Приводим к одному виду: "3 500 ₸", "от 3 000 ₸".
_NUMBER_RE = re.compile(r"\d{1,3}(?: \d{3})+|\d+")
_NBSP = " "  # чтобы "3 500 ₸" не разрывалось переносом строки


def _fmt(n: int) -> str:
    return f"{n:,}".replace(",", _NBSP)


def format_price(raw: str | None) -> str | None:
    if not raw:
        return None
    text = re.sub(r"[  ]", " ", raw)
    # Меньше 100 — не цена: "18+", "№5", "2 человека".
    numbers = [n for n in (int(m.replace(" ", "")) for m in _NUMBER_RE.findall(text)) if n >= 100]
    if not numbers:
        return "бесплатно" if "бесплат" in text.lower() else raw.strip()
    low, high = min(numbers), max(numbers)
    if low != high:
        return f"{_fmt(low)}–{_fmt(high)}{_NBSP}₸"
    prefix = "от " if re.search(r"(?<!\w)от(?!\w)", text.lower()) else ""
    return f"{prefix}{_fmt(low)}{_NBSP}₸"
