import asyncio
import logging
import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from bot.stats import format_report  # noqa: E402
from storage import usage as usage_module  # noqa: E402
from storage.db import init_db, make_engine, make_session_factory  # noqa: E402
from storage.usage import UsageStats  # noqa: E402

TODAY = date(2026, 12, 20)


async def run() -> None:
    engine = make_engine(":memory:")
    await init_db(engine)
    usage = UsageStats(make_session_factory(engine), ignore=frozenset({1}))
    assert "Данных пока нет" in format_report(await usage.report(), 40)

    def on(days_ago: int) -> None:
        usage_module.today_astana = lambda: TODAY - timedelta(days=days_ago)

    on(40)
    usage.record(10, "start")  # давний, в этом месяце заходил один день
    on(10)
    usage.record(10, "today")
    usage.record(20, "week")
    await usage.flush()
    on(1)
    usage.record(20, "today")
    usage.record(30, "start")
    on(0)
    usage.record(1, "today")  # админ
    usage.record(10, "чужое")  # неизвестное действие
    for _ in range(3):
        usage.record(7_000_000_000, "app_game", "Shaker <Quiz>")  # ID больше 32 бит
    usage.record(7_000_000_000, "app_signup", "Shaker <Quiz>")
    usage.record(30, "theme", "Музыка")
    await usage.flush()
    usage.record(7_000_000_000, "app_game", "Shaker <Quiz>")  # та же строка — счётчик растёт

    r = await usage.report()
    assert r.since == TODAY - timedelta(days=40)
    assert (r.today, r.yesterday) == (2, 2), r
    assert (r.week, r.week_new) == (3, 2), r
    assert (r.month, r.month_new, r.month_returned, r.total) == (4, 3, 2, 4), r
    assert (r.week_bot, r.week_app) == (2, 1), r
    assert r.actions["app_game"] == (4, 1), r
    assert r.organizers == [("Shaker <Quiz>", 4, 1)] and r.themes == [("Музыка", 1)]
    text = format_report(r, 40)
    assert "Shaker &lt;Quiz&gt;: 4 / 1" in text and "Подписчиков канала: <b>40</b>" in text
    print(text)

    # База недоступна — данные не теряются и не задваиваются.
    logging.disable(logging.CRITICAL)
    good, usage._session_factory = usage._session_factory, None
    usage.record(40, "today")
    await usage.flush()
    usage._session_factory = good
    assert (await usage.report()).today == 3
    assert (await usage.report()).actions["today"] == (2, 2)

    # Скрипт не накрутит счётчик и не займёт память.
    for _ in range(5000):
        usage.record(50, "today")
    assert sum(usage._pending.values()) == 200
    await engine.dispose()
    print("ok")


if __name__ == "__main__":
    asyncio.run(run())
