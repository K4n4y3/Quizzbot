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


# (шаблон по «названию + адресу» в нижнем регистре, имя, адрес). Порядок важен:
# первое совпадение побеждает.
_KNOWN: list[tuple[re.Pattern[str], str, str | None]] = [
    (re.compile(p), name, address) for p, name, address in [
        (r"garage", "Garage Music Bar", "ул. Александра Кравцова, 6"),
        (r"the bus", "The Bus", "Коргалжинское шоссе, 3"),
        (r"continental", "Continental", "ул. Шокана Уалиханова, 1"),
        (r"pozitiv", "Стендап-бар Pozitiv", "ул. Малика Габдуллина, 18"),
        (r"панаехали", "Панаехали", "ул. Кенесары, 4"),
        (r"взлетный", "Взлётный", "пр. Кабанбай батыра, 34"),
        (r"chill?i grill", "Chili Grill", "ул. Желтоксан, 2Т"),
        (r"harat.*(expo|мангилик)", "Harat's EXPO", "пр. Мангилик Ел, 55"),
        (r"harat.*europe", "Harat's Europe City", "ул. Акмешит, 1/1"),
        (r"harat.*токпанов", "Harat's Токпанова", "ул. Токпанова, 10"),
        (r"harat.*акбулак", "Harat's Акбулак", None),
        (r"harat", "Harat's Желтоксан", "ул. Желтоксан, 2Т"),
        (r"(pinta|пинта).*ауэзов", "Pinta на Ауэзова", "ул. Ауэзова, 8"),
        (r"(pinta|пинта)", "Pinta на Акмешит", "ул. Акмешит, 9/1"),
        (r"draft bar", "Draft bar&grill", "ул. Бейбитшилик, 25"),
        (r"draft", "Draft на Ташенова", "ул. Жумабека Ташенова, 27"),
        (r"xlounge", "xlounge", "ул. Тауелсиздик, 41"),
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
    for pattern, name, known_address in _KNOWN:
        if pattern.search(full):
            return Venue(name, known_address)
    # Незнакомое место: «Название, адрес» в одной строке разделяем по запятой.
    name, _, tail = venue.partition(",")
    return Venue(name.strip() or venue, address or (tail.strip() or None))


def venue_key(name: str) -> str:
    """Ключ для склейки незнакомых мест: без «бар», кавычек, регистра."""
    return " ".join(_NOISE.sub(" ", _latinize(_text(name))).split())
