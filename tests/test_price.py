import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from utils.price import format_price  # noqa: E402

N = " "

# Реальные строки цен с сайтов (декабрь 2026).
CASES = [
    ("3\xa0500\xa0₸", f"3{N}500{N}₸"),
    ("3500 ₸", f"3{N}500{N}₸"),
    ("3 500KZT/ЧЕЛ", f"3{N}500{N}₸"),
    ("3000 KZT", f"3{N}000{N}₸"),
    ("3500тг/ чел", f"3{N}500{N}₸"),
    ("4500тг/чел", f"4{N}500{N}₸"),
    ("Вход 3 000 ₸ с человека", f"3{N}000{N}₸"),
    ("Вход от 3 000 ₸ с человека", f"от 3{N}000{N}₸"),
    ("3500\xa0₸/чел", f"3{N}500{N}₸"),
    ("3 000тңг/чел", f"3{N}000{N}₸"),
    ("3000-3500 тг", f"3{N}000–3{N}500{N}₸"),
    ("Бесплатно", "бесплатно"),
    ("18+ 3000 тг", f"3{N}000{N}₸"),
    (None, None),
    ("", None),
]


def run() -> None:
    for raw, expected in CASES:
        got = format_price(raw)
        assert got == expected, f"{raw!r}: ожидали {expected!r}, получили {got!r}"
    print(f"Все {len(CASES)} тестов цен прошли успешно.")


if __name__ == "__main__":
    run()
