"""
Сбор статистики (сам учёт — storage/usage.py): нажатия в боте, события из
Mini App и текст отчёта для админов.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from html import escape
from typing import Any, Awaitable, Callable

from aiogram import BaseMiddleware
from aiogram.types import CallbackQuery, Message, TelegramObject
from aiogram.utils.web_app import safe_parse_webapp_init_data
from aiohttp import web

from bot.keyboards import BTN_THEMES, BTN_TODAY, BTN_WEEK
from storage.usage import UsageReport, UsageStats
from utils.themes import ALL_THEMES

_TEXT_ACTIONS = {BTN_TODAY: "today", BTN_WEEK: "week", BTN_THEMES: "themes"}
_COMMANDS = {"/start": "start", "/today": "today", "/week": "week", "/themes": "themes"}
_AUTH_LIFETIME = timedelta(days=1)
_MAX_EVENTS = 30
_TOP_THEMES = 5


def action_of(event: TelegramObject) -> tuple[str, str]:
    """Что сделал человек: (действие, подробность)."""
    if isinstance(event, Message):
        text = (event.text or "").strip()
        command = text.split()[0].split("@")[0].lower() if text.startswith("/") else ""
        return _TEXT_ACTIONS.get(text) or _COMMANDS.get(command) or "other", ""
    if isinstance(event, CallbackQuery) and (event.data or "").startswith("theme:"):
        index = event.data.removeprefix("theme:")
        if index.isdecimal() and int(index) < len(ALL_THEMES):
            return "theme", ALL_THEMES[int(index)]
    return "other", ""


class UsageMiddleware(BaseMiddleware):
    def __init__(self, usage: UsageStats) -> None:
        self._usage = usage

    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        user = getattr(event, "from_user", None)
        if user is not None and not user.is_bot:
            self._usage.record(user.id, *action_of(event))
        return await handler(event, data)


def webapp_user_id(token: str, init_data: object) -> int | None:
    """ID человека из подписи Telegram; None — подпись чужая или устарела."""
    if not isinstance(init_data, str):
        return None
    try:
        auth = safe_parse_webapp_init_data(token, init_data)
    except ValueError:
        return None
    if auth.user is None or datetime.now(timezone.utc) - auth.auth_date > _AUTH_LIFETIME:
        return None
    return auth.user.id


def make_track_handler(token: str, usage: UsageStats, load_sources):
    """
    POST /api/track {init_data, events: [[действие, организатор], ...]}.
    load_sources() — корутина: организаторы из расписания. Незнакомые не
    записываем, чтобы в отчёт нельзя было подсунуть свой текст.
    """
    allowed = {"open", "game", "signup", "fav"}

    async def handler(request: web.Request) -> web.Response:
        if "Content-Encoding" in request.headers:  # см. team_poll.py
            return web.Response(status=415)
        try:
            body = await request.json()
            init_data, events = body["init_data"], body["events"]
        except (ValueError, KeyError, TypeError):
            return web.Response(status=400)
        if not isinstance(events, list) or not 1 <= len(events) <= _MAX_EVENTS:
            return web.Response(status=400)
        user_id = webapp_user_id(token, init_data)
        if user_id is None:
            return web.Response(status=401)

        sources = await load_sources()
        for event in events:
            if not (isinstance(event, list) and len(event) == 2 and all(isinstance(x, str) for x in event)):
                continue
            action, source = event
            if action in allowed:
                usage.record(user_id, f"app_{action}", source if source in sources else "")
        return web.Response(status=204)

    return handler


def format_report(r: UsageReport, subscribers: int | None = None) -> str:
    head = "📊 <b>Статистика</b>"
    channel = f"📢 Подписчиков канала: <b>{subscribers}</b>" if subscribers is not None else None
    if r.since is None:
        return "\n\n".join(filter(None, (head, channel, "Данных пока нет. Админы в статистику не входят.")))

    def line(name: str, action: str) -> str:
        times, people = r.actions.get(action, (0, 0))
        return f"{name}: {times} (людей: {people})"

    parts = [
        f"{head}\nСчитаем с {r.since:%d.%m.%Y}, без админов",
        channel,
        "<b>Уникальные люди</b>\n"
        f"Сегодня: <b>{r.today}</b>, вчера: {r.yesterday}\n"
        f"За 7 дней: <b>{r.week}</b>, из них новых: {r.week_new}\n"
        f"За 30 дней: <b>{r.month}</b>, из них новых: {r.month_new}\n"
        f"Всего: <b>{r.total}</b>\n"
        f"Заходили в разные дни (за 30 дней): {r.month_returned}",
        f"<b>Где, за 7 дней</b>\nВ чате с ботом: {r.week_bot}\nВ афише: {r.week_app}",
        "<b>Что делали, за 7 дней</b>\n"
        + "\n".join(
            (
                line("Запустили бота", "start"),
                line("«Сегодня»", "today"),
                line("«Неделя»", "week"),
                line("Выбрали тему", "theme"),
                line("Открыли афишу", "app_open"),
                line("Открыли игру", "app_game"),
                line("Нажали «Записаться»", "app_signup"),
                line("Добавили в избранное", "app_fav"),
                line("Опрос для команды", "app_poll"),
            )
        ),
    ]
    if r.organizers:
        parts.append(
            "<b>Организаторы в афише, за 30 дней</b>\nоткрыли игру / нажали «Записаться»\n"
            + "\n".join(f"{escape(name)}: {opens} / {signups}" for name, opens, signups in r.organizers[:20])
        )
    if r.themes:
        parts.append(
            "<b>Популярные темы в боте, за 30 дней</b>\n"
            + "\n".join(f"{escape(name)}: {n}" for name, n in r.themes[:_TOP_THEMES])
        )
    return "\n\n".join(filter(None, parts))
