"""
Telegram Mini App «Афиша»: страница (webapp/) и данные для неё.

  GET /app          — страница
  GET /app/<файл>   — её скрипт и стили
  GET /api/events   — игры на ближайшие недели одним списком; фильтрует и
                      группирует уже страница, игр немного (пара сотен)
  POST /api/team-poll — прислать пользователю опрос для команды (team_poll.py)
  POST /api/track   — что человек делал на странице, для статистики (stats.py)

Расписание публичное, поэтому данные отдаются без проверки пользователя.
Опрос и статистика — только по подписи Telegram.

Локально, для проверки в обычном браузере:
    python -m bot.webapp      ->  http://localhost:8080/app
"""

from __future__ import annotations

from datetime import timedelta
from pathlib import Path

from aiogram import Bot
from aiohttp import web

from bot.stats import make_track_handler
from bot.team_poll import make_team_poll_handler, team_poll_option
from storage.repository import EventRepository
from storage.usage import UsageStats
from utils.clock import today_astana
from utils.merge import merge_mirrors
from utils.themes import ALL_THEMES, themes_of
from utils.venues import Venue, canonical_venue, venue_key

WEBAPP_DIR = Path(__file__).resolve().parent.parent / "webapp"
_DAYS_AHEAD = 60

# Что странице разрешено загружать: свои файлы, скрипт Telegram, шрифты Google
# и карта (Leaflet с unpkg, плитки OpenStreetMap). Показывать её внутри других
# сайтов может только Telegram.
_CSP = "; ".join((
    "default-src 'none'",
    "script-src 'self' https://telegram.org https://unpkg.com/leaflet@1.9.4/",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com/leaflet@1.9.4/",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data: https://tile.openstreetmap.org https://unpkg.com/leaflet@1.9.4/",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors https://telegram.org https://*.telegram.org",
))


async def events_payload(repo: EventRepository) -> dict:
    today = today_astana()
    rows = await repo.get_upcoming(from_date=today, to_date=today + timedelta(days=_DAYS_AHEAD))
    displayed = merge_mirrors(rows)

    # Одно имя на заведение: незнакомые места с одинаковым ключом («Sigma Bar»,
    # «бар Sigma») получают имя и адрес первого встреченного варианта.
    bars: dict[str, Venue] = {}

    def bar_of(e) -> Venue:
        venue = canonical_venue(e.venue_text, e.address)
        return bars.setdefault(venue_key(venue.name), venue)

    events = [
        {
            "date": e.event_date.isoformat(),
            "time": e.event_time.strftime("%H:%M") if e.event_time else None,
            "source": e.source,
            "title": e.title,
            "venue": e.venue_text,
            "place": e.place_text,
            "price": e.price,
            "url": e.url if e.url and e.url.startswith(("https://", "http://")) else None,
            "themes": sorted(themes_of(e.title, e.source)),
            "bar": bar.name,
            "bar_address": bar.address,
            "bar_lat": bar.lat,
            "bar_lon": bar.lon,
            "poll_option": team_poll_option(e),
        }
        for e in displayed
        for bar in (bar_of(e),)
    ]
    return {"today": today.isoformat(), "themes": ALL_THEMES, "events": events}


def setup_webapp(
    app: web.Application, repo: EventRepository, bot: Bot | None = None, usage: UsageStats | None = None
) -> None:
    async def page(_: web.Request) -> web.FileResponse:
        return web.FileResponse(WEBAPP_DIR / "index.html", headers={"Cache-Control": "no-cache"})

    async def events(_: web.Request) -> web.Response:
        return web.json_response(
            await events_payload(repo), headers={"Cache-Control": "max-age=60"}
        )

    async def set_headers(request: web.Request, response: web.StreamResponse) -> None:
        response.headers["X-Content-Type-Options"] = "nosniff"
        if request.path == "/app":
            response.headers["Content-Security-Policy"] = _CSP
            # Не no-referrer: серверу карт OpenStreetMap нужен адрес сайта.
            response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        # Скрипт и стили без указаний кэшу Telegram на телефоне держал
        # старыми; no-cache — каждый раз сверять по ETag (ответ 304 дешёвый).
        if request.path.startswith("/app/"):
            response.headers["Cache-Control"] = "no-cache"
        if request.path.endswith(".webp"):  # на сервере этого типа нет в таблице
            response.content_type = "image/webp"

    app.on_response_prepare.append(set_headers)
    app.router.add_get("/app", page)
    app.router.add_get("/api/events", events)
    if bot is not None:  # локальный просмотр страницы работает без бота
        async def load_options() -> list[str]:
            return [e["poll_option"] for e in (await events_payload(repo))["events"]]

        def count_poll(user_id: int) -> None:
            if usage is not None:
                usage.record(user_id, "app_poll")

        app.router.add_post("/api/team-poll", make_team_poll_handler(bot, load_options, count_poll))
    if bot is not None and usage is not None:
        async def load_sources() -> set[str]:
            return {e["source"] for e in (await events_payload(repo))["events"]}

        app.router.add_post("/api/track", make_track_handler(bot.token, usage, load_sources))
    app.router.add_static("/app/", WEBAPP_DIR, append_version=True)


if __name__ == "__main__":
    import logging

    from config import database_from_env
    from storage.db import init_db, make_engine, make_session_factory

    logging.basicConfig(level=logging.INFO)

    async def make_app() -> web.Application:
        engine = make_engine(database_from_env())
        await init_db(engine)
        app = web.Application()
        setup_webapp(app, EventRepository(make_session_factory(engine)))
        return app

    import os

    web.run_app(make_app(), host="127.0.0.1", port=int(os.environ.get("PORT", "8080")))
