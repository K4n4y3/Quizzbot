import asyncio
import logging
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from parsers.base import BaseParser
from scheduler import jobs


class FakeParser(BaseParser):
    def __init__(self, name: str, *answers, may_be_empty: bool = False) -> None:
        self.source_name, self.answers, self.calls = name, list(answers), 0
        self.may_be_empty = may_be_empty

    async def parse(self) -> list:
        answer = self.answers[self.calls]
        self.calls += 1
        if isinstance(answer, Exception):
            raise answer
        return answer


async def run() -> None:
    jobs._RETRY_PAUSE_S = 0
    ok = FakeParser("работает", ["игра"])
    flaky = FakeParser("ответил со второго раза", TimeoutError("30000ms"), ["игра 2"])
    down = FakeParser("лежит", TimeoutError("раз"), TimeoutError("два"))
    blank = FakeParser("пустой ответ", [], ["игра 3"])
    quiet = FakeParser("пусто — норма", [], may_be_empty=True)

    results = await jobs.fetch_all([ok, flaky, down, blank, quiet])
    assert results == [["игра"], ["игра 2"], [], ["игра 3"], []]
    assert [p.calls for p in (ok, flaky, down, blank, quiet)] == [1, 2, 2, 2, 1]
    assert flaky.last_ok and flaky.last_error is None
    assert not down.last_ok and "два" in down.last_error
    print("ok")


if __name__ == "__main__":
    logging.disable(logging.CRITICAL)
    asyncio.run(run())
