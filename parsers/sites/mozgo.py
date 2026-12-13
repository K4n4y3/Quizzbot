"""
Парсер ast.mzgb.net (MozgoQuiz).

Vue-приложение, расписание рендерится клиентским JS (curl не находит ни
одной карточки в исходном HTML — проверено), поэтому Playwright. На
главной сейчас только 2 ближайшие игры — отдельной страницы "все игры"
на сайте нет (проверено вживую), это весь список.

У карточек нет стабильных семантических классов (Tailwind, много
одноразовых `text-[20px]`-подобных), кроме `.venue` на площадке/адресе —
поэтому ориентируемся на структуру, а не на конкретные имена классов:

  div.p-6.bg-white                  — панель карточки
    p.font-semibold                  — название (первый такой элемент)
    div.flex.flex-col.gap-4 > div    — три строки: [дата, площадка+адрес, цена]
      строка 0: <p>дата и время</p>
      строка 1: <div><p class="venue">площадка</p><p class="venue">адрес</p></div>
      строка 2: <p>цена</p>

Тип игры ("Music Quiz") в тексте карточки не пишут — он только на картинке
афиши и в ссылке "добавить в календарь" над панелью (параметр text), оттуда
и берём.
"""

from __future__ import annotations

import logging
from urllib.parse import parse_qs, urlsplit

from parsers.browser import goto, open_page, wait_for_items

from models.event import QuizEvent
from parsers.base import BaseParser
from utils.date_parser import DateParseError, extract_date, extract_time

logger = logging.getLogger(__name__)

BASE_URL = "https://ast.mzgb.net/"
PANEL_SELECTOR = "div.p-6.bg-white"


def full_title(title: str, calendar_url: str | None) -> str:
    """"2020-е" + ссылка с типом Music Quiz -> "Music Quiz: 2020-е"."""
    game_type = parse_qs(urlsplit(calendar_url or "").query).get("text", [""])[0].strip()
    if title and "music" in game_type.lower() and game_type.lower() not in title.lower():
        return f"{game_type}: {title}"
    return title


class MozgoQuizParser(BaseParser):
    source_name = "MozgoQuiz"
    uses_browser = True

    async def parse(self) -> list[QuizEvent]:
        cards_data: list[dict] = []

        async with open_page() as page:
            await goto(page, BASE_URL)
            panels = page.locator(PANEL_SELECTOR)
            count = await wait_for_items(panels, timeout=15_000)

            for i in range(count):
                panel = panels.nth(i)
                rows = panel.locator("div.flex.flex-col.gap-4 > div")
                if await rows.count() < 3:
                    continue

                title = await panel.locator("p.font-semibold").first.text_content()
                raw_date = await rows.nth(0).locator("p").first.text_content()
                venue_ps = rows.nth(1).locator("p.venue")
                venue = await venue_ps.nth(0).text_content() if await venue_ps.count() > 0 else None
                address = await venue_ps.nth(1).text_content() if await venue_ps.count() > 1 else None
                price = await rows.nth(2).locator("p").first.text_content()

                calendar = panel.locator("xpath=..").locator("a[href*='calendar.google']")
                calendar_url = (
                    await calendar.first.get_attribute("href") if await calendar.count() > 0 else None
                )

                cards_data.append(
                    {
                        "title": full_title((title or "").strip(), calendar_url),
                        "raw_date": (raw_date or "").strip(),
                        "venue": (venue or "").strip(),
                        "address": (address or "").strip(),
                        "price": (price or "").strip(),
                    }
                )

        events: list[QuizEvent] = []
        for data in cards_data:
            event = self._parse_card(data)
            if event:
                events.append(event)

        return events

    def _parse_card(self, data: dict) -> QuizEvent | None:
        if not data["title"] or not data["raw_date"]:
            return None

        try:
            event_date = extract_date(data["raw_date"])
        except DateParseError:
            logger.warning("MozgoQuiz: не удалось разобрать дату %r", data["raw_date"])
            return None

        event_time = extract_time(data["raw_date"])

        return QuizEvent(
            source=self.source_name,
            title=data["title"],
            event_date=event_date,
            event_time=event_time,
            venue=data["venue"] or "уточняется",
            address=data["address"] or None,
            price=data["price"] or None,
            city="Астана",
            url=BASE_URL,
            raw_text=f"{data['title']} | {data['raw_date']}",
        )
