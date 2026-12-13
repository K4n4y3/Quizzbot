import sys
from datetime import date, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from bot.handlers.schedule import _WEEK_DAYS, _format_events_by_day
from utils.merge import DisplayEvent


def run() -> None:
    events = [
        DisplayEvent("Shaker Quiz", "#ОБОВСЁМ", date(2026, 12, 14), time(20), "Chili Grill",
                     url="https://example.com"),
        DisplayEvent("Day off", "Кино & музыка", date(2026, 12, 14), time(20), "Взлетный"),
        DisplayEvent("Beast Quiz", "Дорамы", date(2026, 12, 15), time(19), "Mr. Baki"),
    ]
    assert _format_events_by_day(events) == (
        "🗓 <b>14 декабря, ПОНЕДЕЛЬНИК</b>\n"
        "• <b>Shaker Quiz 20:00</b> — #\u2060ОБОВСЁМ | <i>Chili Grill</i>\n"
        "• <b>Day off 20:00</b> — Кино &amp; музыка | <i>Взлетный</i>\n"
        "\n"
        "🗓 <b>15 декабря, ВТОРНИК</b>\n"
        "• <b>Beast Quiz 19:00</b> — Дорамы | <i>Mr. Baki</i>"
    )
    assert _WEEK_DAYS == 7
    print("ok")


if __name__ == "__main__":
    run()
