import asyncio
import sys
from datetime import time, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import event  # noqa: E402

from models.event import QuizEvent  # noqa: E402
from storage.db import init_db, make_engine, make_session_factory  # noqa: E402
from storage.repository import EventRepository  # noqa: E402
from utils.clock import today_astana  # noqa: E402


async def run() -> None:
    engine = make_engine(":memory:")
    await init_db(engine)
    factory = make_session_factory(engine)
    bot, scraper = EventRepository(factory, cache_ttl_s=600), EventRepository(factory)
    today = today_astana()

    selects = 0

    @event.listens_for(engine.sync_engine, "before_cursor_execute")
    def count(conn, cursor, statement, *args) -> None:
        nonlocal selects
        selects += statement.startswith("SELECT")

    def game(title: str, days: int, hour: int | None = 19, manual: bool = False) -> QuizEvent:
        return QuizEvent("Сайт", title, today + timedelta(days=days), "Бар",
                         event_time=time(hour) if hour else None, is_manual=manual)

    async def titles(repo: EventRepository, **kw) -> list[str]:
        return [e.title for e in await repo.get_upcoming(**kw)]

    await scraper.save_many([game("сегодня", 0), game("завтра", 1), game("без времени", 1, None), game("потом", 9)])

    # Любое число нажатий, даже одновременных, — одно чтение базы.
    await asyncio.gather(*(titles(bot, from_date=today, to_date=today) for _ in range(20)))
    assert await titles(bot, from_date=today, to_date=today) == ["сегодня"]
    assert selects == 1, selects

    # Из памяти — то же самое и в том же порядке, что из базы.
    for kw in ({}, {"from_date": today + timedelta(days=1)}, {"to_date": today + timedelta(days=6)},
               {"city": "Алматы"}, {"limit": 2}):
        assert await titles(bot, **kw) == await titles(scraper, **kw), kw

    # Ручной квиз виден сразу — и добавленный, и удалённый.
    await bot.save_many([game("ручной", 0, 20, manual=True)])
    assert await titles(bot, to_date=today) == ["сегодня", "ручной"]
    assert await bot.delete_manual((await bot.get_manual_upcoming())[0].id)
    assert await titles(bot, to_date=today) == ["сегодня"]

    # Обход из другого процесса виден, когда истёк срок.
    await scraper.save_many([game("новая", 0, 21)])
    assert await titles(bot, to_date=today) == ["сегодня"]
    bot._cache = (bot._cache[0] - 601, bot._cache[1])
    assert await titles(bot, to_date=today) == ["сегодня", "новая"]

    await engine.dispose()
    print("ok")


if __name__ == "__main__":
    asyncio.run(run())
