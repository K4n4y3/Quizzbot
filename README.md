# Квизы Астана

Telegram-бот с расписанием квизов Астаны: собирает игры разных организаторов
в одном месте.

**Бот:** [@QuizzesAstana_bot](https://t.me/QuizzesAstana_bot)

## Что умеет

- Показывает игры на сегодня и на неделю
- Подбирает игры по теме: музыка, кино, классика и другие
- Открывает «Афишу» — мини-приложение с календарём, поиском и картой баров
- Хранит избранные игры и помогает команде выбрать, куда пойти, опросом

## Технологии

Python, aiogram, SQLAlchemy, Playwright, Telegram Mini Apps.

## Запуск

```bash
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt
playwright install chromium

cp .env.example .env           # впишите настройки
python -m bot.main
```

## Вопросы и ошибки

Нашли ошибку в расписании или хотите добавить свой квиз — создайте
[issue](https://github.com/K4n4y3/Quizzbot/issues).
