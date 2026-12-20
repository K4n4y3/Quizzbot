"""
Статистика использования: кто, в какой день и что делал — счётчиками.

Храним только числовой Telegram ID (без имён и юзернеймов) и сколько раз за
день человек сделал каждое действие. Админов не считаем: их проверки
исказили бы картину, пока пользователей мало.

Записи копятся в памяти и уходят в базу пачкой: бесплатная база Neon после
каждого запроса не спит ещё 5 минут, и писать на каждое нажатие нельзя.
Пачка уходит вслед за чтением расписания (база уже не спит), а если его не
было — через _MAX_WAIT_S. Это меньше 15 минут, после которых засыпает Render.
"""

from __future__ import annotations

import asyncio
import logging
import time
from collections import Counter
from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from storage.db import UsageRow
from storage.repository import _insert
from utils.clock import today_astana

logger = logging.getLogger(__name__)

# Действия в чате с ботом и в Mini App. Других не записываем.
BOT_ACTIONS = ("start", "today", "week", "themes", "theme", "other")
APP_ACTIONS = ("app_open", "app_game", "app_signup", "app_fav", "app_poll")

_MAX_WAIT_S = 12 * 60
_CHUNK = 500  # строк в одном INSERT: у Postgres лимит на число параметров
_MAX_PER_KEY = 200  # больше раз за одну пачку человек столько не нажмёт — это скрипт


@dataclass
class UsageReport:
    since: date | None  # первый день с данными
    today: int
    yesterday: int
    week: int
    week_new: int
    month: int
    month_new: int
    month_returned: int  # заходили хотя бы в два разных дня
    total: int
    week_bot: int
    week_app: int
    actions: dict[str, tuple[int, int]]  # действие -> (раз, человек) за 7 дней
    organizers: list[tuple[str, int, int]]  # (организатор, открытий игр, «Записаться») за 30 дней
    themes: list[tuple[str, int]]  # (тема, раз) за 30 дней


class UsageStats:
    def __init__(
        self, session_factory: async_sessionmaker[AsyncSession], *, ignore: frozenset[int] = frozenset()
    ) -> None:
        self._session_factory = session_factory
        self._ignore = ignore
        self._pending: Counter[tuple[date, int, str, str]] = Counter()
        self._pending_since: float | None = None
        self._flush_lock = asyncio.Lock()
        self._tasks: set[asyncio.Task] = set()

    def record(self, user_id: int, action: str, detail: str = "") -> None:
        if user_id in self._ignore or action not in BOT_ACTIONS + APP_ACTIONS:
            return
        key = (today_astana(), user_id, action, detail)
        if self._pending[key] < _MAX_PER_KEY:
            self._pending[key] += 1
        if self._pending_since is None:
            self._pending_since = time.monotonic()

    async def flush(self) -> None:
        async with self._flush_lock:
            pending, self._pending, self._pending_since = self._pending, Counter(), None
            if not pending:
                return
            rows = [
                {"day": day, "user_id": user_id, "action": action, "detail": detail, "count": count}
                for (day, user_id, action, detail), count in pending.items()
            ]
            try:
                async with self._session_factory() as session:
                    for i in range(0, len(rows), _CHUNK):
                        stmt = _insert(session, UsageRow).values(rows[i : i + _CHUNK])
                        await session.execute(
                            stmt.on_conflict_do_update(
                                index_elements=["day", "user_id", "action", "detail"],
                                set_={"count": UsageRow.count + stmt.excluded.count},
                            )
                        )
                    await session.commit()  # всё или ничего: повтор не задвоит счётчики
            except Exception:
                # Статистика не должна ломать бота: вернём и попробуем позже.
                logger.exception("Не удалось записать статистику")
                self._pending.update(pending)
                self._pending_since = time.monotonic()

    def flush_soon(self) -> None:
        """Записать в фоне, не задерживая ответ пользователю."""
        if self._pending:
            task = asyncio.create_task(self.flush())
            self._tasks.add(task)
            task.add_done_callback(self._tasks.discard)

    async def run(self) -> None:
        """Фоновая задача: не даёт записям залежаться в памяти."""
        while True:
            await asyncio.sleep(30)
            if self._pending_since is not None and time.monotonic() - self._pending_since >= _MAX_WAIT_S:
                await self.flush()

    async def report(self) -> UsageReport:
        await self.flush()
        today = today_astana()
        week, month = today - timedelta(days=6), today - timedelta(days=29)
        people = func.count(UsageRow.user_id.distinct())
        times = func.sum(UsageRow.count)
        first = select(func.min(UsageRow.day).label("day")).group_by(UsageRow.user_id).subquery()
        returned = (
            select(UsageRow.user_id)
            .where(UsageRow.day >= month)
            .group_by(UsageRow.user_id)
            .having(func.count(UsageRow.day.distinct()) >= 2)
            .subquery()
        )

        async with self._session_factory() as session:

            async def one(stmt):
                return (await session.execute(stmt)).scalar_one()

            async def count(*where) -> int:
                return await one(select(people).where(*where))

            async def new_since(day: date) -> int:
                return await one(select(func.count()).select_from(first).where(first.c.day >= day))

            actions = await session.execute(
                select(UsageRow.action, times, people).where(UsageRow.day >= week).group_by(UsageRow.action)
            )
            details = await session.execute(
                select(UsageRow.action, UsageRow.detail, times)
                .where(
                    UsageRow.day >= month,
                    UsageRow.detail != "",
                    UsageRow.action.in_(("app_game", "app_signup", "theme")),
                )
                .group_by(UsageRow.action, UsageRow.detail)
            )
            opens: Counter[str] = Counter()
            signups: Counter[str] = Counter()
            themes: Counter[str] = Counter()
            for action, detail, n in details:
                {"app_game": opens, "app_signup": signups, "theme": themes}[action][detail] += int(n)

            return UsageReport(
                since=await one(select(func.min(UsageRow.day))),
                today=await count(UsageRow.day == today),
                yesterday=await count(UsageRow.day == today - timedelta(days=1)),
                week=await count(UsageRow.day >= week),
                week_new=await new_since(week),
                month=await count(UsageRow.day >= month),
                month_new=await new_since(month),
                month_returned=await one(select(func.count()).select_from(returned)),
                total=await count(),
                week_bot=await count(UsageRow.day >= week, UsageRow.action.in_(BOT_ACTIONS)),
                week_app=await count(UsageRow.day >= week, UsageRow.action.in_(APP_ACTIONS)),
                actions={action: (int(n), who) for action, n, who in actions},
                organizers=sorted(
                    ((name, opens[name], signups[name]) for name in opens.keys() | signups.keys()),
                    key=lambda row: (-row[2], -row[1], row[0]),
                ),
                themes=themes.most_common(),
            )
