"""
Одно название на одно заведение.

Организаторы пишут один и тот же бар по-разному: «Garage music bar»,
«Бар «GARAGE»», «Garage, Кравцова 6», «СONTINENTAL» с кириллической С.
Для списка баров в Mini App сводим их к одному имени и адресу.

Сначала — таблица известных заведений (у сетей вроде Harat's и Pinta
несколько точек, их различаем по адресу). Незнакомое место сводим по
названию без слов «бар», кавычек и регистра.
"""

from __future__ import annotations

import re
from typing import NamedTuple


class Venue(NamedTuple):
    name: str
    address: str | None
    lat: float | None = None
    lon: float | None = None


# (шаблон по «названию + адресу» в нижнем регистре, имя, адрес, широта, долгота).
# Порядок важен: первое совпадение побеждает. Координаты — по адресу из
# OpenStreetMap (декабрь 2026); None — адрес неизвестен, на карте места нет.
_KNOWN: list[tuple[re.Pattern[str], Venue]] = [
    (re.compile(p), Venue(name, address, lat, lon)) for p, name, address, lat, lon in [
        (r"garage", "Garage Music Bar", "ул. Александра Кравцова, 6", 51.157724, 71.442084),
        (r"the bus", "The Bus", "Коргалжинское шоссе, 3", 51.146188, 71.345493),
        (r"continental", "Continental", "ул. Шокана Уалиханова, 1", 51.162551, 71.440191),
        (r"pozitiv", "Стендап-бар Pozitiv", "ул. Малика Габдуллина, 18", 51.165244, 71.432126),
        (r"панаехали", "Панаехали", "ул. Кенесары, 4", 51.161492, 71.400893),
        (r"взлетный", "Взлётный", "пр. Кабанбай батыра, 34", 51.130218, 71.415070),
        (r"chill?i grill", "Chili Grill", "ул. Желтоксан, 2Т", 51.162175, 71.419676),
        (r"harat.*(expo|мангилик)", "Harat's EXPO", "пр. Мангилик Ел, 55", 51.088213, 71.421331),
        (r"harat.*europe", "Harat's Europe City", "ул. Акмешит, 1/1", 51.098867, 71.417562),
        (r"harat.*токпанов", "Harat's Токпанова", "ул. Токпанова, 10", 51.138414, 71.458467),
        (r"harat.*акбулак", "Harat's Акбулак", None, None, None),
        (r"harat", "Harat's Желтоксан", "ул. Желтоксан, 2Т", 51.162451, 71.418793),
        (r"(pinta|пинта).*ауэзов", "Pinta на Ауэзова", "ул. Ауэзова, 8", 51.164726, 71.425391),
        (r"(pinta|пинта)", "Pinta на Акмешит", "ул. Акмешит, 9/1", 51.114192, 71.421864),
        (r"draft bar", "Draft bar&grill", "ул. Бейбитшилик, 25", 51.172213, 71.418633),
        (r"draft", "Draft на Ташенова", "ул. Жумабека Ташенова, 27", 51.154694, 71.451211),
        (r"xlounge", "xlounge", "ул. Тауелсиздик, 41", 51.135109, 71.467162),
        (r"sigma", "Sigma Bar", "пр. Туран, 57а", 51.106910, 71.396306),
        (r"chester", "Chester lounge", "ул. Кайыма Мухамедханова, 4, блок В", 51.137254, 71.401490),
        (r"bla bla", "Bla Bla Bar", "ул. Сыганак, 60/5", 51.122452, 71.428688),
        (r"квартирник", "Квартирник", "ул. Ауэзова, 6/1", 51.163884, 71.425523),
    ]
]

# Кириллические буквы, которыми «подделывают» латиницу (СONTINENTAL).
_LOOKALIKES = str.maketrans("асеорхукмтвн", "aceopxykmtbh")
_NOISE = re.compile(r"[«»\"'`’]|\b(бар|bar|лаундж|lounge)\b")


def _text(s: str) -> str:
    return " ".join(s.lower().replace("ё", "е").replace("`", "'").replace("’", "'").split())


def _latinize(s: str) -> str:
    """Слово, где латиница смешана с кириллицей, переводим в латиницу целиком."""
    def fix(m: re.Match[str]) -> str:
        w = m.group(0)
        return w.translate(_LOOKALIKES) if re.search(r"[a-z]", w) else w
    return re.sub(r"\w+", fix, s)


def canonical_venue(venue: str, address: str | None = None) -> Venue:
    full = _latinize(_text(f"{venue} {address or ''}"))
    for pattern, venue_ in _KNOWN:
        if pattern.search(full):
            return venue_
    # Незнакомое место: «Название, адрес» в одной строке разделяем по запятой.
    name, _, tail = venue.partition(",")
    return Venue(name.strip() or venue, address or (tail.strip() or None))


def venue_key(name: str) -> str:
    """Ключ для склейки незнакомых мест: без «бар», кавычек, регистра."""
    return " ".join(_NOISE.sub(" ", _latinize(_text(name))).split())
