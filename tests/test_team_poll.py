import asyncio
import gzip
import hashlib
import hmac
import json
import sys
import time as clock
from datetime import date, time
from pathlib import Path
from urllib.parse import urlencode

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer

from bot.team_poll import MAX_GAMES, OPT_OUT, make_team_poll_handler, team_poll_option
from utils.merge import DisplayEvent

TOKEN = "123:TEST"


class FakeBot:
    token = TOKEN

    def __init__(self) -> None:
        self.sent = []

    async def send_poll(self, **kwargs) -> None:
        self.sent.append(kwargs)


def init_data(user_id: int = 1, *, token: str = TOKEN, age: int = 0) -> str:
    data = {"auth_date": str(int(clock.time()) - age), "user": json.dumps({"id": user_id, "first_name": "A"})}
    check = "\n".join(f"{k}={v}" for k, v in sorted(data.items()))
    secret = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
    data["hash"] = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
    return urlencode(data)


def test_options() -> None:
    game = DisplayEvent("Shaker Quiz", "Музыка", date(2026, 12, 18), time(19, 30), "Chili Grill")
    assert team_poll_option(game) == "18 дек, пт 19:30 · Shaker Quiz — Музыка (Chili Grill)"
    game.title = "Я" * 70
    assert "Chili" not in team_poll_option(game)
    game.title = "Я" * 200
    assert len(team_poll_option(game)) == 100


async def test_endpoint() -> None:
    bot = FakeBot()
    known = [f"игра {i}" for i in range(20)]

    async def load_options() -> list[str]:
        return known

    app = web.Application()
    app.router.add_post("/api/team-poll", make_team_poll_handler(bot, load_options))
    async with TestClient(TestServer(app)) as client:

        async def send(**changes) -> int:
            body = {"init_data": init_data(), "question": "Куда  идём?", "options": known[:2], "multiple": True}
            response = await client.post("/api/team-poll", json={**body, **changes})
            return response.status

        assert await send(init_data=init_data(token="999:OTHER")) == 401
        assert await send(init_data="") == 401
        assert await send(init_data=init_data(age=2 * 86400)) == 401
        assert await send(options=["купите слона"]) == 409
        assert await send(options=[]) == 400
        assert await send(options=known[: MAX_GAMES + 1]) == 400
        assert await send(question="  ") == 400
        assert (await client.post("/api/team-poll", data="не json")).status == 400
        assert (await client.post("/api/team-poll", json=[1])).status == 400
        assert not bot.sent

        assert await send() == 200
        poll = bot.sent[0]
        assert poll["chat_id"] == 1 and poll["question"] == "Куда идём?"
        assert [o.text for o in poll["options"]] == ["игра 0", "игра 1", OPT_OUT]
        assert poll["is_anonymous"] is False and poll["allows_multiple_answers"] is True

        # Чужие ссылки от имени бота не рассылаем; обычный текст не страдает.
        for i, (question, expected) in enumerate((
            ("Идём? https://evil.example/x?a=1 все", "Идём? все"),
            ("Пишите @scammer или t.me/scam сюда", "Пишите или сюда"),
            ("Приз на Evil-Site.com.", "Приз на ."),
            ("Ребята,идём?Да.Нет.", "Ребята,идём?Да.Нет."),
            ("В 19.30 или 20.00?", "В 19.30 или 20.00?"),
        ), start=100):
            assert await send(init_data=init_data(i), question=question) == 200
            assert bot.sent.pop()["question"] == expected, (bot.sent, question)
        assert await send(init_data=init_data(99), question="https://evil.example") == 400

        # Сжатое тело (маленький запрос, огромный после распаковки) не читаем.
        packed = await client.post(
            "/api/team-poll", data=gzip.compress(b" " * 10_000_000), headers={"Content-Encoding": "gzip"}
        )
        assert packed.status == 415

        assert await send() == 429  # тот же человек сразу ещё раз
        assert await send(init_data=init_data(2), multiple=False) == 200
        assert bot.sent[1]["allows_multiple_answers"] is False


if __name__ == "__main__":
    test_options()
    asyncio.run(test_endpoint())
    print("ok")
