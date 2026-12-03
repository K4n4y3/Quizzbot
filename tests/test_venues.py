import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from utils.venues import canonical_venue, venue_key  # noqa: E402


def name(venue, address=None):
    return canonical_venue(venue, address).name


def test_same_bar_different_spellings():
    spellings = [
        ("Garage music bar", "ул. КРАВЦОВА 6"),
        ("Garage Music Bar", None),
        ("Garage, Кравцова 6", None),
        ("Бар «GARAGE»", "Александра Кравцова, 6"),
        ("Garage music bar, ул.А.Кравцова 6", None),
    ]
    assert {name(v, a) for v, a in spellings} == {"Garage Music Bar"}
    assert name("СONTINENTAL") == name("Лаундж-бар, Continental Шокана Уалиханова, 1)") == "Continental"
    assert name("chilli grill") == name("Chili Grill", "Желтоксан 2Т") == "Chili Grill"
    assert name("Стендап-бар, Pozitiv") == name("Pozitiv")
    assert name("Взлётный") == name("Бар Взлётный")


def test_chain_branches_stay_apart():
    assert name("Draft") != name("Draft bar&grill")
    assert name("Pinta, Ауэзов 8") != name("Бар Пинта", "ул. Акмешит, 9/1")
    harats = {
        name("Harat's Irish Pub", "Желтоксан, 2т"), name("Harat's Желтоксан"),
    }
    assert harats == {"Harat's Желтоксан"}
    assert name("Harat's Pub EXPO") == name("Harat's Irish Pub Expo", "Проспект Мангилик Ел, 55 B2.4")
    assert name("Harat's Europe") == name("Harat`s Irish Pub Europe City", "Акмешит, 1/1")
    assert len({name("Harat's Pub EXPO"), name("Harat's Europe"), name("Harat's Желтоксан"),
                name("Harat's Irish Pub, Токпанова 10"), name("Harat's Pub Акбулак")}) == 5


def test_unknown_venue_split_and_key():
    v = canonical_venue("Новое место, Абая 10")
    assert v.name == "Новое место" and v.address == "Абая 10" and v.lat is None
    assert venue_key("Sigma Bar") == venue_key("бар «Sigma»") == "sigma"


def test_coordinates_in_astana():
    from utils.venues import _KNOWN
    for _, v in _KNOWN:
        if v.lat is None:
            continue
        assert 51.0 < v.lat < 51.3 and 71.2 < v.lon < 71.6, v.name
    v = canonical_venue("Garage, Кравцова 6")
    assert (v.lat, v.lon) == (51.157724, 71.442084)


def run() -> None:
    test_coordinates_in_astana()
    test_same_bar_different_spellings()
    test_chain_branches_stay_apart()
    test_unknown_venue_split_and_key()
    print("Все тесты баров прошли успешно.")


if __name__ == "__main__":
    run()
