"""
Оповещения о поломке источников.

Источник считается сломанным, если парсер упал с ошибкой или (если для него
это не норма) вернул 0 игр — так выглядит сменившаяся вёрстка сайта.
Оповещаем, когда сбой повторился FAIL_STREAK_TO_ALERT обновлений подряд
(разовый сбой — не повод писать), и один раз — когда источник
снова заработал. В промежутке не дублируем, чтобы не слать сообщение
каждые 3 часа.

Если сайт просто не ответил (таймаут, обрыв связи), ждём дольше —
SILENT_STREAK_TO_ALERT: чинить в парсере нечего, прошлые игры остаются в
базе. Так ведёт себя Mozgo: с части машин GitHub его сайт не открывается.
"""

from __future__ import annotations

from parsers.base import BaseParser
from storage.db import SourceHealth
from storage.repository import EventRepository

FAIL_STREAK_TO_ALERT = 2
SILENT_STREAK_TO_ALERT = 4

# Сайт не открылся вовсе. Таймаут ожидания карточек (Locator.wait_for) сюда не
# входит: страница открылась, а игр на ней нет — похоже на новую вёрстку.
_SILENT_MARKS = ("Page.goto: Timeout", "net::ERR_", "ConnectTimeout", "ReadTimeout", "ConnectError")


def _site_silent(parser: BaseParser) -> bool:
    error = parser.last_error or ""
    return not parser.last_ok and any(mark in error for mark in _SILENT_MARKS)


def _failure(parser: BaseParser, events: list) -> str | None:
    if not parser.last_ok:
        return parser.last_error or "ошибка без описания"
    if not events and not parser.may_be_empty:
        return "0 игр без ошибки — возможно, сменилась вёрстка сайта"
    return None


async def check_health(
    repo: EventRepository, parsers: list[BaseParser], results: list[list]
) -> list[str]:
    """Обновляет состояние источников и возвращает тексты оповещений."""
    known = await repo.get_health()
    updated: list[SourceHealth] = []
    alerts: list[str] = []

    for parser, events in zip(parsers, results):
        row = known.get(parser.source_name) or SourceHealth(
            source=parser.source_name, fail_streak=0, alerted=False
        )
        problem = _failure(parser, events)
        if problem:
            row.fail_streak += 1
            silent = _site_silent(parser)
            limit = SILENT_STREAK_TO_ALERT if silent else FAIL_STREAK_TO_ALERT
            if row.fail_streak >= limit and not row.alerted:
                if silent:
                    problem = (
                        "Сайт не отвечает боту. Игры, собранные раньше, остаются в расписании, "
                        "но новых с этого сайта пока не будет."
                    )
                alerts.append(
                    f"⚠️ {parser.source_name}: не обновляется, неудач подряд: {row.fail_streak}.\n{problem}"
                )
                row.alerted = True
        else:
            if row.alerted:
                alerts.append(f"✅ {parser.source_name} снова работает ({len(events)} игр).")
            row.fail_streak, row.alerted = 0, False
        updated.append(row)

    await repo.save_health(updated)
    return alerts
