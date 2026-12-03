from __future__ import annotations

import re

# Одно имя на организатора. Ручные квизы вписывают названия как придётся
# ("Beastcase", "Beast quiz", "Action!", "DayOff Quiz"), и в фильтрах афиши
# один организатор превращался в несколько. Сравниваем без регистра, пробелов,
# знаков и слов "quiz"/"квиз"; явные синонимы — в _ALIASES.
_CANONICAL = [
    "Квиз, плиз!", "Einstein Party", "WOW Quiz", "Shaker Quiz", "Смузи-квиз",
    "Mohito Quiz", "Peace Quiz", "Play Quiz", "Chill Quiz", "MozgoQuiz", "Detequiz",
    "Quizland", "Whiz Quiz", "TezTap", "Day off", "Svoy Quiz", "Saint twins",
    "Beast Quiz", "Action Kinoquiz", "Blackbox", "Talqyla", "Alibi", "Мозгобаттл",
]
_ALIASES = {
    "beastcase": "Beast Quiz",
    "action": "Action Kinoquiz",
    "actionкиноквиз": "Action Kinoquiz",
    "мозгобатл": "Мозгобаттл",
    "эйнштейнparty": "Einstein Party",
    "вауквиз": "WOW Quiz",
    "шейкер": "Shaker Quiz",
    "мохито": "Mohito Quiz",
}
_IGNORED_WORDS = {"quiz", "квиз"}


def _key(name: str) -> str:
    words = re.findall(r"[a-zа-яё0-9]+", name.lower().replace("ё", "е"))
    return "".join(w for w in words if w not in _IGNORED_WORDS)


_BY_KEY = {_key(name): name for name in _CANONICAL} | _ALIASES


def canonical_source(name: str) -> str:
    """Привычное имя организатора; незнакомое возвращаем как есть, без лишних пробелов."""
    return _BY_KEY.get(_key(name), " ".join(name.split()))
