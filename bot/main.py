from __future__ import annotations

import asyncio
import hashlib
import hmac
import logging

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.types import MenuButtonWebApp, WebAppInfo
from aiogram.webhook.aiohttp_server import SimpleRequestHandler, setup_application
from aiohttp import web

from bot.daily_poll import post_daily_poll
from bot.handlers.admin import register_admin_handlers
from bot.handlers.admin import router as admin_router
from bot.handlers.schedule import register_schedule_handlers
from bot.handlers.schedule import router as schedule_router
from bot.webapp import setup_webapp
from config import Config
from scheduler.jobs import ParseCoordinator
from storage.db import init_db, make_engine, make_session_factory
from storage.repository import EventRepository

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger(__name__)


WEBHOOK_PATH = "/webhook"
# Расписание в памяти, чтобы не будить базу на каждое нажатие (см. EventRepository).
_SCHEDULE_CACHE_S = 10 * 60


def _webhook_secret(config: Config) -> str:
    # Telegram присылает его в заголовке каждого запроса — так чужие запросы
    # на /webhook отбрасываются. Если не задан явно, выводим из токена бота:
    # он и так секретный, а настраивать на одну переменную меньше.
    return config.webhook_secret or hashlib.sha256(config.bot_token.encode()).hexdigest()[:32]


async def _run_webhook(bot: Bot, dp: Dispatcher, config: Config, repo: EventRepository) -> None:
    """Режим хостинга: Telegram сам присылает сообщения на наш адрес."""
    secret = _webhook_secret(config)
    url = f"{config.webhook_base_url.rstrip('/')}{WEBHOOK_PATH}"

    app_url = f"{config.webhook_base_url.rstrip('/')}/app"

    @dp.startup()
    async def _set_webhook(bot: Bot) -> None:
        await bot.set_webhook(url, secret_token=secret, allowed_updates=dp.resolve_used_update_types())
        logger.info("Вебхук установлен: %s", url)
        # Кнопка меню слева от поля ввода открывает Mini App «Афиша».
        await bot.set_chat_menu_button(
            menu_button=MenuButtonWebApp(text="Афиша", web_app=WebAppInfo(url=app_url))
        )

    async def health(_: web.Request) -> web.Response:
        return web.Response(text="ok")

    async def daily_poll(request: web.Request) -> web.Response:
        key = request.headers.get("X-Cron-Key") or request.query.get("key")
        if not config.cron_secret or not hmac.compare_digest(key or "", config.cron_secret):
            return web.Response(status=404)
        if not config.channel_id:
            return web.Response(status=500, text="CHANNEL_ID не задан")
        return web.Response(text=await post_daily_poll(bot, repo, config.channel_id))

    app = web.Application()
    app.router.add_get("/", health)
    app.router.add_route("*", "/cron/daily-poll", daily_poll)
    setup_webapp(app, repo, bot)
    SimpleRequestHandler(dispatcher=dp, bot=bot, secret_token=secret).register(app, path=WEBHOOK_PATH)
    setup_application(app, dp, bot=bot)

    runner = web.AppRunner(app)
    await runner.setup()
    await web.TCPSite(runner, "0.0.0.0", config.port).start()
    logger.info("Бот запущен в режиме вебхука на порту %d", config.port)
    await asyncio.Event().wait()


async def main() -> None:
    config = Config.from_env()

    engine = make_engine(config.database)
    await init_db(engine)
    session_factory = make_session_factory(engine)
    repo = EventRepository(session_factory, cache_ttl_s=_SCHEDULE_CACHE_S)

    # На ноутбуке бот парсит сайты сам, по нажатию кнопки (см. ParseCoordinator).
    # На хостинге браузера нет — расписание в базе обновляет GitHub Actions.
    coordinator = None
    if config.parse_on_demand:
        from parsers.registry import build_parsers  # парсеры и Playwright нужны только тут

        coordinator = ParseCoordinator(
            build_parsers(),
            repo,
            max_concurrent=config.max_concurrent_parsers,
            stale_after_minutes=config.parse_interval_minutes,
        )

    bot = Bot(
        token=config.bot_token,
        default=DefaultBotProperties(
            parse_mode=ParseMode.HTML,
            # Карточка-превью ссылки только загромождала бы сообщения бота.
            link_preview_is_disabled=True,
        ),
    )
    dp = Dispatcher()
    dp.include_router(schedule_router)
    dp.include_router(admin_router)
    register_schedule_handlers(schedule_router, repo, coordinator, config)
    register_admin_handlers(admin_router, repo, config, coordinator)

    if config.webhook_base_url:
        await _run_webhook(bot, dp, config, repo)
        return

    # Поллинг и вебхук для одного бота несовместимы: снимаем вебхук. Если бот
    # в это время развёрнут на хостинге, он перестанет получать сообщения до
    # своего перезапуска — локально запускать стоит только с другим токеном
    # или когда хостинг не используется.
    if (await bot.get_webhook_info()).url:
        logger.warning("У бота был вебхук (хостинг) — снимаю его для локального поллинга")
        await bot.delete_webhook()
    logger.info("Бот запущен, поллинг...")
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
