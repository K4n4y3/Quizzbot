from __future__ import annotations

from dataclasses import dataclass
from datetime import date, time

from storage.db import EventRow
from utils.organizers import canonical_source
from utils.price import format_price

# Бренды одной франшизы с зеркальным расписанием (проверено 2026-10-01:
# даты, время, площадка и цены совпадают 1:1). Первый в списке даёт
# название для объединённой строки — у него нет "#524 ИГРА." в заголовке.
_MIRROR_SOURCES = ("WOW Quiz", "Einstein Party")


@dataclass
class DisplayEvent:
    source: str
    title: str
    event_date: date
    event_time: time | None
    venue: str
    address: str | None = None
    price: str | None = None
    url: str | None = None

    @property
    def time_text(self) -> str:
        return self.event_time.strftime("%H:%M") if self.event_time else "время уточняется"

    @property
    def venue_text(self) -> str:
        return "место уточняется" if self.venue == "уточняется" else self.venue

    @property
    def place_text(self) -> str:
        """"Бар, адрес" — адрес не дублируем, если он уже входит в название места."""
        if self.address and self.address.lower() not in self.venue_text.lower():
            return f"{self.venue_text}, {self.address}"
        return self.venue_text


def _venue_key(venue: str) -> str:
    return " ".join(venue.lower().split())


def merge_mirrors(events: list[EventRow]) -> list[DisplayEvent]:
    """
    Склеивает в одну строку игры зеркальных брендов (Einstein Party / WOW
    Quiz), если совпали дата, время и площадка. Остальные источники не
    трогаем — склейка по одному только месту/времени ошибочно объединяла
    бы разные квизы в одном баре.
    """
    result: list[DisplayEvent] = []
    mirror_index: dict[tuple, int] = {}

    seen: set[tuple] = set()
    for e in events:
        source = canonical_source(e.source)
        # Одна и та же игра, добавленная вручную дважды под разными написаниями
        # организатора ("Beastcase" и "Beast Quiz"), после приведения имени — дубль.
        identity = (source, e.title.strip().lower(), e.event_date, e.event_time, _venue_key(e.venue))
        if identity in seen:
            continue
        seen.add(identity)
        display = DisplayEvent(
            source, e.title, e.event_date, e.event_time, e.venue, e.address,
            format_price(e.price), e.url,
        )
        if source not in _MIRROR_SOURCES:
            result.append(display)
            continue

        key = (e.event_date, e.event_time, _venue_key(e.venue))
        idx = mirror_index.get(key)
        if idx is None:
            mirror_index[key] = len(result)
            result.append(display)
            continue

        existing = result[idx]
        if existing.source == source:
            result.append(display)  # два события одного бренда — не дубль
            continue
        existing.source = " / ".join(reversed(_MIRROR_SOURCES))
        if source == _MIRROR_SOURCES[0]:
            existing.title = e.title
            existing.url = e.url or existing.url

    return result
