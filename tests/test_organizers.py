import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from utils.organizers import canonical_source  # noqa: E402

CASES = [
    # варианты из ручных записей, встречавшиеся в базе
    ("Beastcase", "Beast Quiz"),
    ("Beast Quiz", "Beast Quiz"),
    ("beast quiz", "Beast Quiz"),
    ("Action!", "Action Kinoquiz"),
    ("Action Kinoquiz", "Action Kinoquiz"),
    ("Action Киноквиз", "Action Kinoquiz"),
    ("DayOff Quiz", "Day off"),
    ("Day off", "Day off"),
    ("Svoy quiz", "Svoy Quiz"),
    ("Teztap", "TezTap"),
    ("TEZTAP", "TezTap"),
    ("Saint Twins", "Saint twins"),
    ("Sainttwins", "Saint twins"),
    ("МОЗГОБАТТЛ", "Мозгобаттл"),
    ("Мозгобатл", "Мозгобаттл"),
    ("BlackBox", "Blackbox"),
    # спарсенные — без изменений
    ("Квиз, плиз!", "Квиз, плиз!"),
    ("Смузи-квиз", "Смузи-квиз"),
    ("MozgoQuiz", "MozgoQuiz"),
    ("Detequiz", "Detequiz"),
    ("Einstein Party / WOW Quiz", "Einstein Party / WOW Quiz"),
    # незнакомый — как есть, без лишних пробелов
    ("  Новый   Квиз ", "Новый Квиз"),
]


def run() -> None:
    for raw, expected in CASES:
        got = canonical_source(raw)
        assert got == expected, f"{raw!r}: ожидали {expected!r}, получили {got!r}"
    print(f"Все {len(CASES)} тестов организаторов прошли успешно.")


if __name__ == "__main__":
    run()
