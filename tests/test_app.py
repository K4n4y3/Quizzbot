"""Бот целиком в режиме вебхука: адреса, заголовки и ответ на команду."""
import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from aiogram import Bot, Dispatcher  # noqa: E402
from aiogram.client.session.base import BaseSession  # noqa: E402
from aiogram.methods import SendMessage  # noqa: E402
from aiohttp import ClientSession  # noqa: E402

from bot import main as app_main  # noqa: E402
from bot.handlers.admin import register_admin_handlers, router as admin_router  # noqa: E402
from bot.handlers.schedule import register_schedule_handlers, router as schedule_router  # noqa: E402
from bot.stats import UsageMiddleware  # noqa: E402
from config import Config  # noqa: E402
from storage.db import init_db, make_engine, make_session_factory  # noqa: E402
from storage.repository import EventRepository  # noqa: E402
from storage.usage import UsageStats  # noqa: E402
from tests.test_team_poll import init_data  # noqa: E402

ADMIN, GUEST = 111, 222


class FakeSession(BaseSession):
    def __init__(self) -> None:
        super().__init__()
        self.calls = []

    async def close(self) -> None: ...

    async def stream_content(self, *args, **kwargs):  # pragma: no cover
        yield b""

    async def make_request(self, bot, method, timeout=None):
        self.calls.append(method)
        return True


async def run() -> None:
    engine = make_engine(":memory:")
    await init_db(engine)
    repo = EventRepository(make_session_factory(engine), cache_ttl_s=600)
    usage = UsageStats(make_session_factory(engine), ignore=frozenset({ADMIN}))
    repo.after_read = usage.flush_soon
    port = 18080
    config = Config(
        bot_token="123:TEST", database=":memory:", parse_interval_minutes=60, default_city="Астана",
        max_concurrent_parsers=1, admin_user_ids=frozenset({ADMIN}), channel_id="-1",
        webhook_base_url="https://bot.test", webhook_secret="s3", port=port, parse_on_demand=False,
        github_token=None, github_repo="x/y",
    )
    session = FakeSession()
    bot, dp = Bot(config.bot_token, session=session), Dispatcher()
    dp.include_router(schedule_router)
    dp.include_router(admin_router)
    register_schedule_handlers(schedule_router, repo, None, config)
    register_admin_handlers(admin_router, repo, config, None, usage)
    dp.message.outer_middleware(UsageMiddleware(usage))
    dp.callback_query.outer_middleware(UsageMiddleware(usage))
    server = asyncio.create_task(app_main._run_webhook(bot, dp, config, repo, usage))
    base = f"http://127.0.0.1:{port}"

    async with ClientSession() as http:
        for _ in range(50):
            try:
                async with http.get(base) as r:
                    assert r.status == 200
                break
            except OSError:
                await asyncio.sleep(0.1)

        async with http.get(f"{base}/app") as r:
            assert r.status == 200 and "frame-ancestors" in r.headers["Content-Security-Policy"]
            assert r.headers["X-Content-Type-Options"] == "nosniff"
        async with http.get(f"{base}/app/art/cat-home.webp") as r:
            assert r.status == 200 and r.content_type == "image/webp"
            assert r.headers["Cache-Control"] == "no-cache"
        async with http.get(f"{base}/api/events") as r:
            assert r.status == 200 and "events" in await r.json()
        for path in ("/cron/daily-poll", "/cron/daily-poll?key=s3", "/.env", "/app/..%2fconfig.py"):
            async with http.get(base + path) as r:
                assert r.status == 404, path

        async def update(user: int, text: str, secret: str = "s3") -> tuple[int, list[str]]:
            session.calls.clear()
            body = {"update_id": 1, "message": {
                "message_id": 1, "date": 1, "text": text, "chat": {"id": user, "type": "private"},
                "from": {"id": user, "is_bot": False, "first_name": "A"},
                "entities": [{"type": "bot_command", "offset": 0, "length": len(text)}] if text[0] == "/" else [],
            }}
            headers = {"X-Telegram-Bot-Api-Secret-Token": secret, "Content-Type": "application/json"}
            async with http.post(f"{base}/webhook", data=json.dumps(body), headers=headers) as r:
                status = r.status
            await asyncio.sleep(0.2)
            return status, [c.text for c in session.calls if isinstance(c, SendMessage)]

        status, texts = await update(GUEST, "/start")
        assert status == 200 and len(texts) == 1 and texts[0].startswith("Привет"), (status, texts)
        assert (await update(GUEST, "/today"))[1] == ["На сегодня квизов не нашлось."]
        assert await update(GUEST, "/start", secret="чужой".encode().hex()) == (401, [])
        for command in ("/refresh", "/post_today", "/add_event", "/bulk_add", "/my_events", "/stats", "📊 Статистика", "⚙️ Админ"):
            assert (await update(GUEST, command))[1] == [], command  # не админ — тишина
            assert (await update(ADMIN, command))[1], command
            await update(ADMIN, "/cancel")

        # Статистика: гость посчитан, админ — нет, события из афиши — только по подписи.
        async def track(data: str, events) -> int:
            async with http.post(f"{base}/api/track", json={"init_data": data, "events": events}) as r:
                return r.status

        assert await track(init_data(GUEST), [["open", ""], ["game", "<b>чужой</b>"], ["взлом", ""], 5]) == 204
        assert await track(init_data(ADMIN), [["open", ""]]) == 204
        assert await track(init_data(GUEST, token="9:X"), [["open", ""]]) == 401
        assert await track(init_data(GUEST), []) == 400
        report = await usage.report()
        assert (report.total, report.week_bot, report.week_app) == (1, 1, 1), report
        assert report.actions["today"] == (1, 1) and report.actions["app_open"] == (1, 1), report
        assert report.organizers == [] and set(report.actions) >= {"app_game", "start"}, report
        text = (await update(ADMIN, "📊 Статистика"))[1][0]
        assert "Всего: <b>1</b>" in text, text

    server.cancel()
    await engine.dispose()
    print("ok")


if __name__ == "__main__":
    asyncio.run(asyncio.wait_for(run(), 40))
