"""
Опрос для команды из избранного в Mini App.

Сама страница не может отправить опрос в чужой чат — Telegram этого не
позволяет. Поэтому бот присылает опрос человеку в личный чат, а тот
пересылает его команде: у пересланного опроса голоса общие.
"""

from __future__ import annotations

import logging
import re
import time
from datetime import datetime, timedelta, timezone

from aiogram import Bot
from aiogram.exceptions import TelegramAPIError, TelegramForbiddenError
from aiogram.types import InputPollOption
from aiogram.utils.web_app import safe_parse_webapp_init_data
from aiohttp import web

from utils.clock import WEEKDAYS_RU
from utils.merge import DisplayEvent

logger = logging.getLogger(__name__)

MAX_GAMES = 11  # у опроса до 12 вариантов, последний занимает OPT_OUT
OPT_OUT = "Не смогу ❌"
_MAX_OPTION_LEN = 100
_MAX_QUESTION_LEN = 200
# Ссылки и @имена из вопроса убираем: опрос пересылают от имени бота, и
# чужая ссылка выглядела бы как его рекомендация.
_LINK = re.compile(r"\w+://\S*|[\w-]+(?:\.[\w-]+)*\.(?:[a-z]{2,}|рф|қаз)(?:[/?:]\S*)?(?![\w-])|@\w+", re.IGNORECASE)
_AUTH_LIFETIME = timedelta(days=1)
_COOLDOWN_SECONDS = 5
_WEEKDAYS_SHORT = dict(zip(WEEKDAYS_RU, ("пн", "вт", "ср", "чт", "пт", "сб", "вс")))
_MONTHS_SHORT = ("янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек")


def team_poll_option(e: DisplayEvent) -> str:
    """"18 дек, пт 19:30 · Shaker Quiz — Музыка (Chili Grill)". Если не
    влезает в лимит, сначала жертвуем баром, потом обрезаем название."""
    d = e.event_date
    when = f"{d.day} {_MONTHS_SHORT[d.month - 1]}, {_WEEKDAYS_SHORT[WEEKDAYS_RU[d.weekday()]]}"
    if e.event_time:
        when += f" {e.time_text}"
    text = f"{when} · {e.source} — {e.title}"
    if len(text) + len(e.venue_text) + 3 <= _MAX_OPTION_LEN:
        return f"{text} ({e.venue_text})"
    return text if len(text) <= _MAX_OPTION_LEN else text[: _MAX_OPTION_LEN - 1] + "…"


def make_team_poll_handler(bot: Bot, load_options):
    """load_options() — корутина: варианты всех предстоящих игр. Принимаем
    только их, чтобы от имени бота нельзя было разослать чужой текст."""
    last_sent: dict[int, float] = {}

    async def handler(request: web.Request) -> web.Response:
        # Сжатое тело страница не шлёт, а распакованным оно может занять всю память.
        if "Content-Encoding" in request.headers:
            return web.json_response({"error": "bad_request"}, status=415)
        try:
            body = await request.json()
            question, options = body["question"], body["options"]
            init_data, multiple = body["init_data"], body.get("multiple") is True
        except (ValueError, KeyError, TypeError, AttributeError):
            return web.json_response({"error": "bad_request"}, status=400)
        if not isinstance(question, str) or not isinstance(init_data, str) or not isinstance(options, list):
            return web.json_response({"error": "bad_request"}, status=400)

        try:
            auth = safe_parse_webapp_init_data(bot.token, init_data)
        except ValueError:
            return web.json_response({"error": "unauthorized"}, status=401)
        if auth.user is None or datetime.now(timezone.utc) - auth.auth_date > _AUTH_LIFETIME:
            return web.json_response({"error": "unauthorized"}, status=401)

        question = " ".join(_LINK.sub(" ", question).split())[:_MAX_QUESTION_LEN]
        if not question or not 1 <= len(options) <= MAX_GAMES:
            return web.json_response({"error": "bad_request"}, status=400)
        known = set(await load_options())
        if not all(isinstance(o, str) and o in known for o in options):
            return web.json_response({"error": "outdated"}, status=409)

        user_id = auth.user.id
        now = time.monotonic()
        if now - last_sent.get(user_id, -_COOLDOWN_SECONDS) < _COOLDOWN_SECONDS:
            return web.json_response({"error": "too_often"}, status=429)
        for uid in [u for u, t in last_sent.items() if now - t >= _COOLDOWN_SECONDS]:
            del last_sent[uid]
        last_sent[user_id] = now

        try:
            # Разметку отключаем: у бота по умолчанию HTML, и "<" в названии
            # сломал бы отправку. Голоса открытые — команде важно, кто идёт.
            await bot.send_poll(
                chat_id=user_id,
                question=question,
                question_parse_mode=None,
                options=[
                    InputPollOption(text=o, text_parse_mode=None)
                    for o in [*dict.fromkeys(options), OPT_OUT]
                ],
                is_anonymous=False,
                allows_multiple_answers=multiple,
            )
        except TelegramForbiddenError:
            return web.json_response({"error": "bot_blocked"}, status=403)
        except TelegramAPIError:
            logger.exception("Не удалось отправить опрос для команды")
            return web.json_response({"error": "telegram"}, status=502)
        return web.json_response({"ok": True})

    return handler
