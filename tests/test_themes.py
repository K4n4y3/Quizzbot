import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from utils.themes import themes_of

CLASSIC = "Классика / обо всём"
MOVIES = "Кино, музыка, сериалы, мультфильмы"
MUSIC = "Музыка"
GAMES = "Видеоигры"
OTHER = "Прочее"

CASES = [
    # Музыка
    ("Угадай мелодию: 90-е (ЛАЙТ)", {MUSIC}),
    ("Караоке-квиз: РУССКИЕ ХИТЫ СУПЕР-ЛАЙТ", {MUSIC}),
    ("[music party] 100 хитов ASTANA #4", {MUSIC}),
    ("Квиз, плиз! [music party] изи 2010-е", {MUSIC}),
    ("Музыкальное лото", {MUSIC}),
    ("Музыкальный марафон: 128 вопросов", {MUSIC}),
    ("Тусич под хиты 2005-2015", {MUSIC}),
    ("Квиз-вечеринка: ТАНЦУЕМ И ПОЁМ! №3", {MUSIC}),
    ("Ән мен Әнші", {MUSIC}),
    # Классика / обо всём
    ("Квиз, плиз! [изи] ASTANA #1", {CLASSIC}),
    ("Квиз, плиз! [новички] ASTANA #823", {CLASSIC}),
    ("Квиз, плиз! [включаем логику] ASTANA #5", {CLASSIC}),
    ("Квиз, плиз! ASTANA #824", {CLASSIC}),
    ("Квиз, плиз! 100 вопросов обо всём ASTANA #5", {CLASSIC}),
    ("#570 ИГРА. КЛАССИКА FUN. ОБО ВСЁМ НА ИЗИ", {CLASSIC}),
    ("Классическая игра", {CLASSIC}),
    ("Классический Мохито (Новогодняя версия) №7", {CLASSIC}),
    ("НОВОГОДНИЙ МИКС ЛАЙТ №1", {CLASSIC}),
    # Кино и музыка
    ("[кино и музыка] изи ASTANA #26", {MOVIES}),
    ("Кино и музыка", {MOVIES}),
    ("КМС: Черный юмор", {MOVIES}),
    ("КМС: КИНО, МУЛЬТФИЛЬМЫ, СЕРИАЛЫ", {MOVIES}),
    ("НОВОГОДНИЙ МЕДИА-МИКС ЛАЙТ: музыка, кино, мультфильмы, сериалы", {MOVIES}),
    ("ГАРРИ ПОТТЕР [ЛАЙТ. ФИЛЬМЫ И КНИГИ]", {MOVIES}),
    ("Властелин Колец и Хоббит (все части)", {MOVIES}),
    ("Теория Большого Взрыва №3", {MOVIES}),
    ("F.R.I.E.N.D.S: НОВОГОДНИЙ ЛАЙТ №2", {MOVIES}),
    ("Друзья", {MOVIES}),
    ("Отчаянные домохозяйки", {MOVIES}),
    ("Сваты: НОВОГОДНИЙ ЛАЙТ №2", {MOVIES}),
    ("Кухня №3", {MOVIES}),
    ("Игра престолов, Дом Дракона", {MOVIES}),
    ("КЛАССИКА ДЕТСТВА: CARTOON NETWORK, JETIX", {MOVIES}),
    ("СОВЕТСКИЕ ФИЛЬМЫ", {MOVIES}),
    ("#572 ИГРА. МАРВЕЛ КИНОВСЕЛЕННАЯ", {MOVIES}),
    ("Мультимедийный новогодний квиз", {MOVIES}),
    ("Голодные игры", {MOVIES}),
    ("Один дома №1", {MOVIES}),
    ("Қазақ киносы", {MOVIES}),
    # Видеоигры
    ("ВИДЕОИГРЫ [УГАДАЙКА. 100 ВОПРОСОВ]", {GAMES}),
    ("Дота 2", {GAMES}),
    ("Counter-Strike", {GAMES}),
    # Прочее
    ("ЧЁРНЫЙ КВИЗ [C НОВОГОДНИМ ТУРОМ]", {OTHER}),
    ("Черный юмор", {OTHER}),
    ("Новогодний квиз-сюрприз №2", {OTHER}),
    ("География и путешествия №4", {OTHER}),
    ("УГАДАЙ ВОКРУГ СВЕТА", {OTHER}),
    ("Литература №2", {OTHER}),
]


def run() -> None:
    failed = []
    for title, expected in CASES:
        got = themes_of(title)
        if got != expected:
            failed.append(f"{title!r}: {sorted(got)} вместо {sorted(expected)}")
    # Тема организатора по-прежнему добавляется.
    assert themes_of("Сезон 4, игра №3", "Blackbox") == {CLASSIC}
    assert themes_of("Наглядный урок", "Detequiz") == {"Детективы"}
    # "Music Quiz" у MozgoQuiz только на картинке, в названии — десятилетие.
    assert themes_of("2020-е", "MozgoQuiz") == {MUSIC}
    assert themes_of("Новогодняя классика", "MozgoQuiz") == {CLASSIC}
    assert themes_of("2020-е", "Другой квиз") == {OTHER}
    if failed:
        raise AssertionError("\n".join(failed))
    print(f"ok: {len(CASES)} названий")


if __name__ == "__main__":
    run()
