import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from parsers.sites.mozgo import full_title

CALENDAR = "https://calendar.google.com/calendar/u/0/r/eventedit?text={}&dates=20261216T2000000"


def run() -> None:
    assert full_title("2020-е", CALENDAR.format("Music Quiz")) == "Music Quiz: 2020-е"
    assert full_title("Music Quiz 90-е", CALENDAR.format("Music Quiz")) == "Music Quiz 90-е"
    assert full_title("Классика", CALENDAR.format("MozgoQuiz")) == "Классика"
    assert full_title("Классика", None) == "Классика"
    assert full_title("", CALENDAR.format("Music Quiz")) == ""
    print("ok")


if __name__ == "__main__":
    run()
