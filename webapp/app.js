"use strict";

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const MONTHS = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август",
  "сентябрь", "октябрь", "ноябрь", "декабрь"];
const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа",
  "сентября", "октября", "ноября", "декабря"];
const WD_SHORT = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];
const WD_FULL = ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"];

// Постоянный и различимый цвет у каждого известного организатора (ключ —
// название в нижнем регистре без пробелов и знаков). Einstein Party и WOW Quiz
// — один организатор, поэтому цвет общий.
const ORG_COLORS = {
  "квизплиз": "#e25822", "einsteinparty": "#875692", "wowquiz": "#875692",
  "shakerquiz": "#0067a5", "смузиквиз": "#e68fac", "mohitoquiz": "#008856",
  "peacequiz": "#5fa8e0", "playquiz": "#f6a600", "chillquiz": "#2bb5c4",
  "mozgoquiz": "#be0032", "detequiz": "#7a5230", "quizland": "#8db600",
  "whizquiz": "#b3446c", "teztap": "#e6c300", "dayoff": "#f99379", "dayoffquiz": "#f99379",
  "svoyquiz": "#a89060", "sainttwins": "#848482", "beastquiz": "#a33a1f", "beastcase": "#a33a1f",
  "actionkinoquiz": "#d500f9", "action": "#d500f9", "blackbox": "#5c6b7a",
  "talqyla": "#00a693", "alibi": "#9c6ade",
};

const ICONS = {
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  send: "M21 3L3 10.5l7 3.5 3.5 7zM21 3L10 14",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  moon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z",
  auto: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  close: "M6 6l12 12M18 6L6 18",
  next: "M9 5l7 7-7 7",
  back: "M15 5l-7 7 7 7",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  sparks: "M14 2L5 8M18 13H6M14 23L6 18",
};
// Темы: полное имя, короткое имя, рисунок (webapp/art), два цвета фона
// плитки, цвет точки в календаре, пояснение. Порядок — порядок тегов в
// карточке игры, от самой конкретной темы к общей.
const THEME_INFO = [
  ["Аниме", "Аниме", "anime.svg", "#fbeaf0", "#f5dbe8", "#ec4899", "Тайтлы и персонажи"],
  ["Дорамы", "Дорамы", "dorama.svg", "#f8e9ea", "#efd9e6", "#f43f5e", "Азиатские сериалы"],
  ["Детективы", "Детективы", "detective.webp", "#fbeee7", "#f9e1d2", "#b45309", "Расследования и улики"],
  ["Мемы", "Мемы", "memes.svg", "#fdf3e2", "#f9e6cf", "#eab308", "Шутки из интернета"],
  ["Футбол", "Футбол", "football.webp", "#f6e8e6", "#f4dbe5", "#22a34a", "Матчи и игроки"],
  ["18+", "18+", "adult.svg", "#fbe9e6", "#f6d8d6", "#dc2626", "Только для взрослых"],
  ["Видеоигры", "Видеоигры", "games.webp", "#f6e5e5", "#e3d8ed", "#3b82f6", "От ретро до новинок"],
  ["Музыка", "Музыка", "music.webp", "#f4e7eb", "#e1d3ea", "#8b5cf6", "Мелодии, караоке, хиты"],
  ["Кино, музыка, сериалы, мультфильмы", "Кино и сериалы", "movies.webp", "#f5ebef", "#e7d8eb", "#f97316", "Фильмы, сериалы, мультфильмы"],
  ["Классика / обо всём", "Классика", "classic.svg", "#f1ecf8", "#dcdcf3", "#14b8a6", "Вопросы обо всём"],
  ["Прочее", "Разные темы", "other.webp", "#f6ebeb", "#f0e1ea", "#94a3b8", "Всё, что не вошло в другие темы"],
];
const THEMES = new Map(THEME_INFO.map(([name, short, art, t1, t2, color, about], i) =>
  [name, { name, short, art, tint: `--t1:${t1};--t2:${t2}`, color, about, order: i }]));
const themeInfo = (name) => THEMES.get(name) || { ...THEMES.get("Прочее"), name, short: name, about: "", order: 99 };
const themeArt = (info) => el("img", { class: "art", src: `app/art/t-${info.art}?v=11`, alt: "" });

const state = {
  data: null,
  view: "afisha",
  period: "7",          // today | 7 | 30 | all
  selectedDay: null,    // "YYYY-MM-DD" — выбран день в календаре
  search: "",
  orgs: new Set(),      // пусто — все организаторы
  themes: new Set(),
  viewMonth: null,      // Date: первое число показываемого месяца
  favs: new Set(),
  unpicked: new Set(),  // избранное, с которого сняли галочку: в подборку не идёт
  barsMode: "map",      // map | list
  barOnMap: null,       // бар, выбранный на карте
  barSearch: "",
  barsToday: false,     // на карте только бары, где играют сегодня
  openTheme: null,      // тема, открытая на вкладке «Темы»
  sendMode: "poll",     // poll | text — чем отправлять подборку команде
  pollMultiple: true,
  pollStatus: "",       // "" | sending | done | текст ошибки
};

// --- утилиты ---------------------------------------------------------------

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "style") node.style.cssText = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  for (const child of children) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function icon(name, size = 22) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  for (const [k, v] of Object.entries({
    width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
    "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true",
  })) svg.setAttribute(k, v);
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

const parseDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const isoDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (iso, n) => { const d = parseDate(iso); d.setDate(d.getDate() + n); return isoDate(d); };
const weekday = (iso) => (parseDate(iso).getDay() + 6) % 7; // 0 = понедельник
const dayMonth = (iso) => { const d = parseDate(iso); return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`; };
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
const gamesWord = (n) => `${n} ${plural(n, "игра", "игры", "игр")}`;

function orgColor(source) {
  const key = source.split(" / ")[0].toLowerCase().replace(/[^a-zа-яё0-9]/g, "");
  if (ORG_COLORS[key]) return ORG_COLORS[key];
  // Новый, незнакомый организатор: оттенок из всего круга — совпадение маловероятно.
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `hsl(${h % 360} 60% 48%)`;
}

function openLink(url) {
  if (tg && tg.openLink) tg.openLink(url);
  else window.open(url, "_blank", "noopener");
}

// --- тема оформления ---------------------------------------------------------
// Три режима: «как в Telegram» (по умолчанию), светлая, тёмная. Выбор
// запоминаем на устройстве.

const SCHEMES = [
  { id: "auto", label: "как в Telegram", icon: "auto" },
  { id: "light", label: "светлая", icon: "sun" },
  { id: "dark", label: "тёмная", icon: "moon" },
];
let schemePref = "auto";
try { schemePref = localStorage.getItem("scheme") || "auto"; } catch (_) { /* нет localStorage */ }
if (!SCHEMES.some((x) => x.id === schemePref)) schemePref = "auto";

function systemIsDark() {
  return tg && tg.colorScheme
    ? tg.colorScheme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
}

// Шапка Telegram продолжает верх страницы: сиреневый там, где есть рисунок.
function syncTelegramColors() {
  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue(name).trim();
  try {
    if (tg && tg.isVersionAtLeast && tg.isVersionAtLeast("6.1")) {
      tg.setHeaderColor(color(state.view === "afisha" || state.view === "fav" ? "--hero" : "--bg"));
      tg.setBackgroundColor(color("--bg"));
    }
  } catch (_) { /* старый клиент Telegram — оставляем его цвета */ }
}

function applyColorScheme() {
  const dark = schemePref === "dark" || (schemePref === "auto" && systemIsDark());
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  syncTelegramColors();

  const scheme = SCHEMES.find((x) => x.id === schemePref);
  const btn = document.getElementById("scheme-btn");
  btn.replaceChildren(icon(scheme.icon, 20));
  btn.setAttribute("aria-label", `Тема оформления: ${scheme.label}. Нажмите, чтобы сменить`);
  btn.title = `Тема: ${scheme.label}`;
}

document.getElementById("scheme-btn").addEventListener("click", () => {
  const i = SCHEMES.findIndex((x) => x.id === schemePref);
  schemePref = SCHEMES[(i + 1) % SCHEMES.length].id;
  try { localStorage.setItem("scheme", schemePref); } catch (_) { /* не сохранится — не страшно */ }
  applyColorScheme();
});
applyColorScheme();
if (tg && tg.onEvent) tg.onEvent("themeChanged", applyColorScheme);
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyColorScheme);

// --- поделиться игрой ----------------------------------------------------------

const BOT_LINK = "https://t.me/QuizzesAstana_bot";

function shareText(text, url) {
  const link = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  if (tg && tg.openTelegramLink && tg.isVersionAtLeast && tg.isVersionAtLeast("6.1")) {
    tg.openTelegramLink(link);
  } else if (navigator.share) {
    navigator.share({ text, url }).catch(() => {});
  } else {
    window.open(link, "_blank", "noopener");
  }
}

const whenText = (e) => `${capitalize(WD_FULL[weekday(e.date)])}, ${dayMonth(e.date)}${e.time ? `, ${e.time}` : ""}`;
const gameText = (e) => [`${e.source} — ${e.title}`, `🗓 ${whenText(e)}`, `📍 ${e.place}`, e.price ? `💳 ${e.price}` : null]
  .filter(Boolean).join("\n");

const shareGame = (e) => shareText(gameText(e), e.url || BOT_LINK);

// Длина сообщения Telegram ограничена, поэтому игр в подборке не больше 12.
const MAX_SHARED = 12;

function favsText() {
  const games = pickedFavs();
  const parts = games.slice(0, MAX_SHARED).map(gameText);
  if (games.length > MAX_SHARED) parts.push(`…и ещё ${gamesWord(games.length - MAX_SHARED)}`);
  return [favMessage(), ...parts].filter(Boolean).join("\n\n");
}

// --- статистика --------------------------------------------------------------
// Для админов: сколько людей открывают игры и нажимают «Записаться».
// Копим пару секунд и шлём одним запросом; ошибки человеку не важны.

const trackQueue = [];
let trackTimer = null;

function track(action, e) {
  if (!tg || !tg.initData) return; // страница открыта не в Telegram
  trackQueue.push([action, e ? e.source : ""]);
  clearTimeout(trackTimer);
  if (trackQueue.length >= 30) sendTrack();
  else trackTimer = setTimeout(sendTrack, 2000);
}

function sendTrack() {
  clearTimeout(trackTimer);
  if (!trackQueue.length) return;
  fetch("/api/track", {
    method: "POST",
    keepalive: true, // дойдёт, даже если приложение закроют
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ init_data: tg.initData, events: trackQueue.splice(0) }),
  }).catch(() => {});
}
document.addEventListener("visibilitychange", () => { if (document.hidden) sendTrack(); });

// --- избранное ---------------------------------------------------------------
// Храним короткие ключи игр: в облаке Telegram (видно на всех устройствах
// пользователя, лимит значения 4096 символов) и копией в localStorage.

const FAV_KEY = "fav";
const cloud = tg && tg.CloudStorage && tg.isVersionAtLeast && tg.isVersionAtLeast("6.9") ? tg.CloudStorage : null;

function eventKey(e) {
  let h = 2166136261;
  for (const ch of `${e.date}|${e.time}|${e.source}|${e.title}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36);
}

function saveFavs() {
  // Прошедшие игры из избранного выбрасываем, чтобы не копились.
  if (state.data) {
    const alive = new Set(state.data.events.map(eventKey));
    for (const k of state.favs) if (!alive.has(k)) state.favs.delete(k);
  }
  const value = [...state.favs].join(",");
  try { localStorage.setItem(FAV_KEY, value); } catch (_) { /* приватный режим */ }
  if (cloud) cloud.setItem(FAV_KEY, value.slice(0, 4096));
}

function loadFavs(onCloud) {
  try {
    (localStorage.getItem(FAV_KEY) || "").split(",").filter(Boolean).forEach((k) => state.favs.add(k));
  } catch (_) { /* нет доступа к localStorage */ }
  if (cloud) {
    cloud.getItem(FAV_KEY, (err, value) => {
      if (!err && value) value.split(",").filter(Boolean).forEach((k) => state.favs.add(k));
      onCloud();
    });
  }
}

function toggleFav(e) {
  const key = eventKey(e);
  if (state.favs.has(key)) state.favs.delete(key); else { state.favs.add(key); track("fav", e); }
  state.unpicked.delete(key);
  if (tg && tg.HapticFeedback) tg.HapticFeedback.selectionChanged();
  saveFavs();
  render();
  if (sheetStack.length) drawSheet();
}

// --- фильтрация ------------------------------------------------------------

function matchesBase(e) {
  if (state.orgs.size && !state.orgs.has(e.source)) return false;
  if (state.search) {
    const hay = `${e.title} ${e.source} ${e.place}`.toLowerCase();
    if (!state.search.split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}
const matchesTheme = (e) => !state.themes.size || e.themes.some((t) => state.themes.has(t));

function dateRange() {
  const today = state.data.today;
  if (state.selectedDay) return [state.selectedDay, state.selectedDay];
  if (state.period === "today") return [today, today];
  if (state.period === "all") return [today, "9999-12-31"];
  return [today, addDays(today, Number(state.period) - 1)];
}
const inRange = (e, [from, to]) => e.date >= from && e.date <= to;

// --- Расписание --------------------------------------------------------------

function relativeDay(iso) {
  const today = state.data.today;
  return capitalize(iso === today ? "сегодня" : iso === addDays(today, 1) ? "завтра" : WD_FULL[weekday(iso)]);
}

function renderHeader(visibleCount) {
  const [from, to] = dateRange();
  const all = !state.selectedDay && state.period === "all";
  let headline, range = "";
  if (from === to) headline = `${relativeDay(from)}, ${dayMonth(from)}`;
  else if (all) headline = "Все игры";
  else {
    headline = state.period === "7" ? "Ближайшая неделя" : "Ближайший месяц";
    range = `${dayMonth(from)} – ${dayMonth(to)} · `;
  }
  document.getElementById("headline").textContent = headline;
  document.getElementById("date-line").textContent = range + gamesWord(visibleCount);
  document.getElementById("show-all").hidden = all;
}

function renderThemeChips(base) {
  const range = dateRange();
  const counts = new Map();
  for (const e of base) {
    if (!inRange(e, range)) continue;
    for (const t of e.themes) counts.set(t, (counts.get(t) || 0) + 1);
  }
  for (const t of state.themes) if (!counts.has(t)) counts.set(t, 0);
  // Выбранные темы — первыми, чтобы не прятались за краем ленты.
  const items = [...counts].sort((a, b) =>
    state.themes.has(b[0]) - state.themes.has(a[0]) ||
    (a[0] === "Прочее") - (b[0] === "Прочее") || b[1] - a[1] || themeInfo(a[0]).order - themeInfo(b[0]).order);
  const chip = (active, onclick, ...content) => el("button", {
    class: "chip" + (active ? " active" : ""), type: "button", "aria-pressed": String(active), onclick,
  }, ...content);
  document.getElementById("theme-chips").replaceChildren(
    chip(!state.themes.size, () => { state.themes.clear(); render(); }, "Все темы"),
    ...items.map(([name, n]) => chip(state.themes.has(name), () => {
      if (state.themes.has(name)) state.themes.delete(name); else state.themes.add(name);
      render();
    }, themeInfo(name).short, el("span", { class: "cnt" }, n))));
}

function gamesByDate(games) {
  const map = new Map();
  for (const e of games) {
    if (!map.has(e.date)) map.set(e.date, []);
    map.get(e.date).push(e);
  }
  return map;
}

function toggleDay(iso) {
  state.selectedDay = state.selectedDay === iso ? null : iso;
  render();
}

// Цветные точки: какие темы играют в этот день (не больше трёх, частые первыми).
function themeDots(games) {
  const counts = new Map();
  for (const e of games) for (const t of e.themes) counts.set(t, (counts.get(t) || 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3);
  return el("span", { class: "dots" }, ...top.map(([t]) => el("i", { style: `background:${themeInfo(t).color}` })));
}

function renderWeek(filtered) {
  const box = document.getElementById("week");
  box.hidden = state.period !== "7";
  if (box.hidden) return;
  const byDate = gamesByDate(filtered);
  box.replaceChildren(...Array.from({ length: 7 }, (_, i) => {
    const iso = addDays(state.data.today, i);
    const n = (byDate.get(iso) || []).length;
    const on = state.selectedDay === iso;
    return el("button", {
      class: "week-day" + (on ? " selected" : ""), type: "button", disabled: n ? null : "",
      "aria-pressed": String(on), "aria-label": `${relativeDay(iso)}, ${dayMonth(iso)}, ${n ? gamesWord(n) : "игр нет"}`,
      onclick: () => toggleDay(iso),
    },
    el("span", { class: "wd" }, WD_SHORT[weekday(iso)]),
    el("span", { class: "n" }, parseDate(iso).getDate()),
    el("span", { class: "c" }, n ? gamesWord(n) : "—"));
  }));
}

function renderCalendar(filtered) {
  const grid = document.getElementById("cal-grid");
  const byDate = gamesByDate(filtered);
  const today = state.data.today;
  const month = state.viewMonth;
  document.getElementById("month-title").textContent = `${MONTHS[month.getMonth()]} ${month.getFullYear()}`;

  const todayMonth = parseDate(today);
  document.getElementById("prev-month").disabled =
    month.getFullYear() === todayMonth.getFullYear() && month.getMonth() === todayMonth.getMonth();

  grid.replaceChildren(...WD_SHORT.map((w) => el("div", { class: "cal-wd" }, w)));
  for (let i = 0; i < weekday(isoDate(month)); i++) grid.append(el("div"));

  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = isoDate(new Date(month.getFullYear(), month.getMonth(), d));
    const games = byDate.get(iso) || [];
    const n = games.length;
    const past = iso < today;
    const cls = ["day", past ? "past" : n ? "has" : "empty"];
    if (iso === today) cls.push("today");
    if (state.selectedDay === iso) cls.push("selected");

    const btn = el("button", {
      class: cls.join(" "), type: "button", "aria-label": `${dayMonth(iso)}, ${n ? gamesWord(n) : "игр нет"}`,
      "aria-pressed": n ? String(state.selectedDay === iso) : null,
    }, el("span", { class: "n" }, d), themeDots(games));
    if (!past && n) {
      btn.addEventListener("click", () => toggleDay(iso));
    } else {
      btn.disabled = true;
    }
    grid.append(btn);
  }

  document.querySelectorAll("#periods button").forEach((b) => {
    // Выбран один день недели или месяца — период остаётся отмеченным.
    const on = b.dataset.period === state.period &&
      (!state.selectedDay || (state.period !== "today" && state.selectedDay < addDays(today, Number(state.period))));
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  });
}

function renderOrgChips() {
  const orgCount = {};
  for (const e of state.data.events) orgCount[e.source] = (orgCount[e.source] || 0) + 1;
  const orgs = Object.entries(orgCount).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  document.getElementById("org-chips").replaceChildren(...orgs.map(([name, count]) =>
    el("button", {
      class: "chip" + (state.orgs.has(name) ? " active" : ""), type: "button",
      "aria-pressed": String(state.orgs.has(name)),
      onclick: () => {
        if (state.orgs.has(name)) state.orgs.delete(name); else state.orgs.add(name);
        render();
      },
    }, el("span", { class: "dot", style: `background:${orgColor(name)}` }), name, el("span", { class: "cnt" }, count))));

  const badge = document.getElementById("filter-count");
  badge.hidden = !state.orgs.size;
  badge.textContent = state.orgs.size;
}

function favButton(e) {
  const fav = state.favs.has(eventKey(e));
  return el("button", {
    class: "fav", type: "button", "aria-pressed": String(fav),
    "aria-label": fav ? "Убрать из избранного" : "В избранное", onclick: () => toggleFav(e),
  }, icon("heart", 22));
}

function gameCard(e, before = null) {
  return el("article", { class: "game" },
    before,
    el("button", { class: "open", type: "button", "aria-haspopup": "dialog", onclick: () => openGame(e) },
      el("span", { class: "time-pill" }, e.time || "—"),
      el("span", { class: "body" },
        el("span", { class: "org" }, e.source),
        el("span", { class: "title" }, e.title),
        el("span", { class: "place" }, icon("pin", 13), el("span", {}, e.place)),
        e.price ? el("span", { class: "price" }, e.price) : null)),
    favButton(e));
}

function dayHeader(iso, count) {
  return el("div", { class: "day-head" },
    el("h3", {}, `${relativeDay(iso)}, ${dayMonth(iso)}`),
    el("span", { class: "count" }, gamesWord(count)));
}

function gamesByDay(games, emptyText, { card = gameCard, headers = true } = {}) {
  if (!games.length) return [el("p", { class: "empty-state" }, emptyText)];
  const byDay = new Map();
  for (const e of games) {
    if (!byDay.has(e.date)) byDay.set(e.date, []);
    byDay.get(e.date).push(e);
  }
  const nodes = [];
  for (const [iso, list] of [...byDay].sort((a, b) => a[0].localeCompare(b[0]))) {
    list.sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
    if (headers) nodes.push(dayHeader(iso, list.length));
    nodes.push(...list.map((e) => card(e)));
  }
  return nodes;
}

function renderAfisha() {
  const base = state.data.events.filter(matchesBase);
  const filtered = base.filter(matchesTheme);
  const range = dateRange();
  const visible = filtered.filter((e) => inRange(e, range));
  renderHeader(visible.length);
  renderThemeChips(base);
  renderWeek(filtered);
  renderCalendar(filtered);
  renderOrgChips();
  document.getElementById("list").replaceChildren(...gamesByDay(visible, "Под эти условия игр не нашлось.",
    { headers: range[0] !== range[1] })); // для одного дня дата уже есть в заголовке
}

// --- листы снизу: игра, бар, отправка команде -----------------------------------
// Листы складываются стопкой: из карточки бара можно открыть игру, а
// «закрыть» вернёт к бару. В стопке лежат функции, которые рисуют лист.

const sheetStack = [];
let sheetOpener = null;

function drawSheet() {
  document.getElementById("game-sheet").replaceChildren(...sheetStack[sheetStack.length - 1]().filter(Boolean));
}

function showTopSheet() {
  drawSheet();
  document.getElementById("overlay").hidden = false;
  document.body.classList.add("locked");
  const sheet = document.getElementById("game-sheet");
  sheet.scrollTop = 0;
  sheet.focus();
  syncBackButton();
}

function openSheet(draw) {
  if (!sheetStack.length) sheetOpener = document.activeElement;
  sheetStack.push(draw);
  showTopSheet();
}

function closeSheet() {
  sheetStack.pop();
  if (sheetStack.length) { showTopSheet(); return; }
  document.getElementById("overlay").hidden = true;
  document.body.classList.remove("locked");
  if (sheetOpener && sheetOpener.isConnected) sheetOpener.focus({ preventScroll: true });
  syncBackButton();
}

function closeAllSheets() {
  if (!sheetStack.length) return;
  sheetStack.length = 1;
  closeSheet();
}

const closeButton = () => el("button", {
  class: "round-btn", type: "button", "aria-label": "Закрыть", onclick: closeSheet,
}, icon("close", 20));

document.getElementById("overlay").addEventListener("click", (ev) => {
  if (ev.target.id === "overlay") closeSheet();
});
document.addEventListener("keydown", (ev) => {
  if (!sheetStack.length) return;
  if (ev.key === "Escape") closeSheet();
  if (ev.key !== "Tab") return;
  // Пока лист открыт, Tab ходит только по его кнопкам.
  const items = [...document.querySelectorAll("#game-sheet button:not([disabled]), #game-sheet input")];
  const first = items[0], last = items[items.length - 1];
  if (ev.shiftKey && (document.activeElement === first || document.activeElement.id === "game-sheet")) {
    ev.preventDefault(); last.focus();
  } else if (!ev.shiftKey && document.activeElement === last) {
    ev.preventDefault(); first.focus();
  }
});

const openGame = (e) => { track("game", e); openSheet(() => gameSheet(e)); };

function gameSheet(e) {
  const themes = e.themes.map(themeInfo).sort((a, b) => a.order - b.order);
  const fact = (name, value) => el("div", { class: "fact" }, el("dt", {}, name), el("dd", {}, value));
  const knownPlace = e.venue !== "место уточняется";
  let placeButton = null;
  if (knownPlace && e.bar_lat != null) {
    placeButton = el("button", {
      class: "mini-btn", type: "button", onclick: () => { closeAllSheets(); showBarOnMap(e.bar); },
    }, "На карте");
  } else if (knownPlace) {
    placeButton = el("button", {
      class: "mini-btn", type: "button", onclick: () => open2gis({ name: e.bar, address: e.bar_address }),
    }, "2GIS");
  }
  return [
    el("div", { class: "head" },
      el("div", { class: "tags" }, ...themes.map((t) => el("span", { class: "tag" }, t.short))),
      favButton(e), closeButton()),
    el("p", { class: "org" }, e.source),
    el("h2", { id: "sheet-title" }, e.title),
    el("dl", { class: "facts" },
      fact("Когда", `${dayMonth(e.date)}, ${WD_SHORT[weekday(e.date)]}${e.time ? `, ${e.time}` : ""}`),
      fact("Цена", e.price || "не указана")),
    el("div", { class: "place-row" },
      el("div", {},
        el("div", { class: "name" }, knownPlace ? e.bar : "Место уточняется"),
        knownPlace && e.bar_address ? el("div", { class: "addr" }, e.bar_address) : null),
      placeButton),
    el("div", { class: "sheet-actions" },
      e.url
        ? el("button", { class: "primary-btn", type: "button", onclick: () => { track("signup", e); sendTrack(); openLink(e.url); } }, "Записаться на сайте")
        : el("p", { class: "sheet-note" }, "Ссылки на запись нет — запишитесь у организатора."),
      el("button", { class: "soft-btn", type: "button", onclick: () => shareGame(e) }, icon("send", 18), "Отправить друзьям")),
  ];
}

const openBar = (name) => openSheet(() => barSheet(name));

function barSheet(name) {
  const bar = barList(state.data.events).find((b) => b.name === name);
  return [
    el("div", { class: "head" }, el("h2", { id: "sheet-title" }, bar.name), closeButton()),
    bar.address ? el("p", { class: "org" }, bar.address) : null,
    el("div", { class: "sheet-actions row" },
      el("button", { class: "primary-btn", type: "button", onclick: () => open2gis(bar) }, "Открыть в 2GIS"),
      state.barsMode === "list" && bar.lat != null ? el("button", {
        class: "soft-btn", type: "button", onclick: () => { closeAllSheets(); showBarOnMap(name); },
      }, "На карте") : null),
    ...gamesByDay(bar.games, "Игр пока нет."),
  ];
}

// --- отправка подборки команде ---------------------------------------------------

const MAX_POLL_GAMES = 11; // столько принимает сервер (bot/team_poll.py)
const POLL_OPT_OUT = "Не смогу ❌";
const POLL_ERRORS = {
  unauthorized: "Закройте приложение, откройте его снова из бота и повторите.",
  outdated: "Расписание обновилось. Откройте приложение заново и повторите.",
  too_often: "Опрос только что отправлен. Подождите несколько секунд.",
  bot_blocked: "Бот не может вам написать. Нажмите в боте /start и повторите.",
};

const favMessage = () => document.getElementById("fav-message").value.trim();

function openSend() {
  state.pollStatus = "";
  openSheet(sendSheet);
}

function sendSheet() {
  const games = pickedFavs().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const tab = (mode, label) => el("button", {
    type: "button", class: state.sendMode === mode ? "active" : "", "aria-pressed": String(state.sendMode === mode),
    onclick: () => { state.sendMode = mode; drawSheet(); },
  }, label);
  return [
    el("div", { class: "head" }, el("h2", { id: "sheet-title" }, "Отправить команде"), closeButton()),
    el("div", { class: "periods two" }, tab("poll", "Опрос"), tab("text", "Список")),
    ...(state.sendMode === "poll" ? pollPart(games) : textPart()),
  ];
}

function pollPart(games) {
  if (state.pollStatus === "done") {
    return [
      el("div", { class: "done" }, el("strong", {}, "Опрос уже в чате с ботом"),
        el("p", {}, "Перешлите его в чат команды. Голоса у пересланного опроса общие, и видно, кто за что.")),
      el("div", { class: "sheet-actions" },
        el("button", { class: "primary-btn", type: "button", onclick: () => tg.close() }, "Перейти в чат")),
    ];
  }
  const question = favMessage();
  let problem = "";
  if (!tg || !tg.initData) problem = "Опрос работает, только когда приложение открыто в Telegram.";
  else if (games.length > MAX_POLL_GAMES) problem = `В опрос помещается до ${MAX_POLL_GAMES} игр, отмечено ${games.length}. Снимите лишние галочки.`;
  else if (!question) problem = "Напишите сообщение для команды — это вопрос опроса.";
  const sending = state.pollStatus === "sending";

  const multiple = el("input", {
    type: "checkbox", role: "switch", onchange: (ev) => { state.pollMultiple = ev.target.checked; },
  });
  multiple.checked = state.pollMultiple;
  return [
    el("label", { class: "switch-row" }, "Несколько вариантов ответа", multiple),
    el("div", { class: "bubble" },
      el("strong", {}, question || "Ваш вопрос"),
      el("ul", {}, ...games.map((e) => el("li", {}, e.poll_option)), el("li", {}, POLL_OPT_OUT))),
    el("div", { class: "sheet-actions" },
      el("button", {
        class: "primary-btn", type: "button", disabled: problem || sending ? "" : null,
        onclick: () => sendPoll(question, games.map((e) => e.poll_option)),
      }, icon("send", 18), sending ? "Отправляю…" : "Получить опрос от бота"),
      el("p", { class: "sheet-note", role: "status" },
        problem || (!sending && state.pollStatus) || "Бот пришлёт опрос вам, а вы перешлёте его в чат команды.")),
  ];
}

async function sendPoll(question, options) {
  state.pollStatus = "sending";
  drawSheet();
  try {
    const response = await fetch("/api/team-poll", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ init_data: tg.initData, question, options, multiple: state.pollMultiple }),
    });
    if (response.ok) state.pollStatus = "done";
    else {
      const body = await response.json().catch(() => ({}));
      state.pollStatus = POLL_ERRORS[body.error] || "Не получилось отправить опрос. Попробуйте ещё раз.";
    }
  } catch (_) {
    state.pollStatus = "Нет связи. Проверьте интернет и попробуйте ещё раз.";
  }
  if (sheetStack[sheetStack.length - 1] === sendSheet) drawSheet();
}

function textPart() {
  const text = favsText();
  const copy = el("button", { class: "soft-btn", type: "button" }, icon("copy", 18), "Скопировать текст");
  copy.addEventListener("click", async () => {
    let label = "Скопировано";
    try { await navigator.clipboard.writeText(text); } catch (_) { label = "Не получилось скопировать"; }
    copy.replaceChildren(label);
  });
  return [
    el("div", { class: "bubble text" }, text),
    el("div", { class: "sheet-actions" },
      el("button", { class: "primary-btn", type: "button", onclick: () => shareText(text, BOT_LINK) }, icon("send", 18), "Выбрать чат"),
      copy),
  ];
}

// --- Темы, Бары, Избранное ---------------------------------------------------

function openTheme(name) {
  state.openTheme = name;
  window.scrollTo(0, 0);
  render();
}

function renderThemes() {
  const page = document.getElementById("theme-page");
  const all = document.getElementById("theme-all");
  page.hidden = !state.openTheme;
  all.hidden = Boolean(state.openTheme);
  if (state.openTheme) {
    const info = themeInfo(state.openTheme);
    const games = state.data.events.filter((e) => e.themes.includes(state.openTheme));
    page.replaceChildren(
      el("button", { class: "link-btn back", type: "button", onclick: () => openTheme(null) }, icon("back", 18), "Все темы"),
      el("header", { class: "theme-head", style: info.tint },
        themeArt(info),
        el("h1", {}, info.short),
        el("p", {}, info.about),
        el("span", { class: "tag" }, `Впереди ${gamesWord(games.length)}`)),
      ...gamesByDay(games, "Игр по этой теме пока нет."));
    return;
  }
  const counts = new Map();
  for (const e of state.data.events) for (const t of e.themes) counts.set(t, (counts.get(t) || 0) + 1);
  const items = [...counts].sort((a, b) => (a[0] === "Прочее") - (b[0] === "Прочее") || b[1] - a[1]);
  document.getElementById("theme-grid").replaceChildren(...items.map(([name, n]) => {
    const info = themeInfo(name);
    const sparks = icon("sparks", 24);
    sparks.classList.add("sparks");
    return el("button", { class: "tile", type: "button", style: info.tint, onclick: () => openTheme(name) },
      themeArt(info), sparks,
      el("span", { class: "name" }, info.short),
      el("span", { class: "cnt" }, gamesWord(n)),
      icon("next", 18));
  }));
}

// Карта: Leaflet и плитки OpenStreetMap грузятся только
// при первом открытии вкладки «Бары».
const LEAFLET = {
  css: ["https://unpkg.com/leaflet@1.9.4/dist/leaflet.css", "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="],
  js: ["https://unpkg.com/leaflet@1.9.4/dist/leaflet.js", "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="],
};
const ASTANA = [51.14, 71.43];
const mapState = { loading: null, map: null, tiles: null, layer: null, markers: new Map(), failed: false, fitted: false };

function loadLeaflet() {
  if (mapState.loading) return mapState.loading;
  const add = (tag, attrs) => new Promise((resolve, reject) => {
    const node = document.createElement(tag);
    Object.assign(node, attrs, { crossOrigin: "anonymous" });
    node.onload = resolve;
    node.onerror = reject;
    document.head.append(node);
  });
  mapState.loading = Promise.all([
    add("link", { rel: "stylesheet", href: LEAFLET.css[0], integrity: LEAFLET.css[1] }),
    add("script", { src: LEAFLET.js[0], integrity: LEAFLET.js[1] }),
  ]);
  return mapState.loading;
}

function setMapTiles() {
  // Плитки OpenStreetMap (без ключа). Тёмная тема — CSS-фильтром по слою
  // плиток (см. app.css), поэтому слой один на обе темы.
  if (!mapState.map || mapState.tiles) return;
  mapState.tiles = window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mapState.map);
}

function open2gis(bar) {
  const query = bar.address ? `${bar.name}, ${bar.address}` : bar.name;
  openLink(`https://2gis.kz/astana/search/${encodeURIComponent(query)}`);
}

function showBarOnMap(name) {
  state.barsMode = "map";
  state.barOnMap = name;
  state.barSearch = "";
  state.barsToday = false;
  document.getElementById("bar-search").value = "";
  showView("bars");
  focusBar(name);
}

function selectBar(name) {
  state.barOnMap = name;
  renderBars();
  openBar(name);
}

async function renderMap(list) {
  const box = document.getElementById("map");
  if (mapState.failed) return;
  try {
    await loadLeaflet();
  } catch (_) {
    mapState.failed = true;
    box.replaceChildren(el("div", { class: "map-note" }, "Карта не загрузилась. Откройте бары списком."));
    return;
  }
  if (document.getElementById("map").offsetParent === null) return; // пока грузилось, вкладку сменили
  const L = window.L;
  if (!mapState.map) {
    mapState.map = L.map(box, { zoomControl: false, attributionControl: true }).setView(ASTANA, 12);
    L.control.zoom({ position: "bottomright" }).addTo(mapState.map);
    mapState.layer = L.layerGroup().addTo(mapState.map);
    // Названия баров — только вблизи: на карте всего города они слипаются.
    const syncNames = () => box.classList.toggle("near", mapState.map.getZoom() >= 14);
    mapState.map.on("zoomend", syncNames);
    syncNames();
  }
  setMapTiles();
  mapState.map.invalidateSize();

  mapState.layer.clearLayers();
  mapState.markers.clear();
  const points = [];
  for (const bar of list) {
    if (bar.lat == null) continue;
    const active = bar.name === state.barOnMap;
    const pin = el("div", { class: "marker" },
      el("div", { class: "pin" + (active ? " active" : "") }, el("span", {}, bar.games.length)),
      el("div", { class: "pin-name" }, bar.name));
    const marker = L.marker([bar.lat, bar.lon], {
      icon: L.divIcon({ html: pin, className: "", iconSize: [34, 34], iconAnchor: [17, 38] }),
      title: bar.name, alt: bar.name, keyboard: true, zIndexOffset: active ? 1000 : 0,
    }).on("click", () => selectBar(bar.name));
    marker.addTo(mapState.layer);
    mapState.markers.set(bar.name, marker);
    points.push([bar.lat, bar.lon]);
  }
  if (points.length && !mapState.fitted) {
    mapState.map.fitBounds(points, { padding: [30, 30], maxZoom: 14 });
    mapState.fitted = true;
  }
}

// Карта может ещё грузиться, поэтому наводимся после отрисовки меток.
async function focusBar(name) {
  await mapState.rendered;
  const marker = mapState.markers.get(name);
  if (marker) mapState.map.setView(marker.getLatLng(), 15);
}

function barList(events) {
  const bars = new Map();
  for (const e of events) {
    if (e.venue === "место уточняется") continue;
    const bar = bars.get(e.bar) ||
      { name: e.bar, address: e.bar_address, lat: e.bar_lat, lon: e.bar_lon, games: [] };
    bar.games.push(e);
    bars.set(e.bar, bar);
  }
  const list = [...bars.values()].sort((a, b) => b.games.length - a.games.length || a.name.localeCompare(b.name));
  for (const bar of list) {
    bar.next = bar.games.reduce((a, b) => (`${b.date}${b.time}` < `${a.date}${a.time}` ? b : a));
  }
  return list;
}

function renderBars() {
  const today = state.data.today;
  const words = state.barSearch.split(/\s+/).filter(Boolean);
  const list = barList(state.data.events.filter((e) => !state.barsToday || e.date === today))
    .filter((bar) => words.every((w) => `${bar.name} ${bar.address || ""}`.toLowerCase().includes(w)));
  document.getElementById("bars-line").textContent = list.length
    ? `${list.length} ${plural(list.length, "место", "места", "мест")} ${state.barsToday ? "с играми сегодня" : "с играми"}`
    : "Таких баров не нашлось";
  const todayButton = document.getElementById("bars-today");
  todayButton.classList.toggle("active", state.barsToday);
  todayButton.setAttribute("aria-pressed", String(state.barsToday));
  const mapMode = state.barsMode === "map";
  document.querySelectorAll("#bars-mode button").forEach((b) => {
    const on = b.dataset.mode === state.barsMode;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  });
  document.getElementById("bars-map-box").hidden = !mapMode;
  document.getElementById("bars").hidden = mapMode;

  if (!mapMode) {
    document.getElementById("bars").replaceChildren(...list.map((bar) => el("button", {
      class: "bar-item", type: "button", "aria-haspopup": "dialog", onclick: () => openBar(bar.name),
    },
    el("span", { class: "body" },
      el("span", { class: "name" }, bar.name),
      bar.address ? el("span", { class: "addr" }, bar.address) : null,
      el("span", { class: "next" }, `${gamesWord(bar.games.length)} · ближайшая `,
        el("b", {}, `${dayMonth(bar.next.date)}${bar.next.time ? `, ${bar.next.time}` : ""}`))),
    icon("next", 18))));
    return;
  }

  mapState.rendered = renderMap(list);
}

const favGames = () => state.data.events.filter((e) => state.favs.has(eventKey(e)));
const pickedFavs = () => favGames().filter((e) => !state.unpicked.has(eventKey(e)));

function renderSendBar() {
  const n = pickedFavs().length;
  const btn = document.getElementById("send-favs");
  btn.disabled = !n;
  btn.replaceChildren(icon("send", 18), n ? `Отправить подборку команде (${n})` : "Отметьте игры галочкой");
}

function renderPickAll() {
  document.getElementById("pick-all").textContent =
    favGames().every((e) => !state.unpicked.has(eventKey(e))) ? "Снять все" : "Выбрать все";
}

function renderFavBadge() {
  const n = favGames().length;
  const badge = document.getElementById("fav-count");
  badge.hidden = !n;
  badge.textContent = n;
}

function renderFavs() {
  const games = favGames();
  document.getElementById("fav-team").hidden = !games.length;
  document.getElementById("send-bar").hidden = !games.length;
  renderSendBar();
  renderPickAll();
  const card = (e) => {
    const key = eventKey(e);
    const box = el("input", {
      type: "checkbox", "aria-label": `Отправить команде: ${e.source}, ${e.title}`,
      onchange: (ev) => {
        if (ev.target.checked) state.unpicked.delete(key); else state.unpicked.add(key);
        renderSendBar();
        renderPickAll();
      },
    });
    box.checked = !state.unpicked.has(key);
    return gameCard(e, el("label", { class: "pick" }, box));
  };
  document.getElementById("fav-list").replaceChildren(...gamesByDay(games,
    "Пока пусто. Нажмите на сердечко у игры в расписании — она появится здесь.", { card }));
}

// --- общее -------------------------------------------------------------------

// Кнопка «Назад» в шапке Telegram: закрывает лист, выходит из темы ко всем
// темам, с других вкладок возвращает в расписание, а там закрывает
// календарь или фильтр.
const backButton = tg && tg.BackButton && tg.isVersionAtLeast && tg.isVersionAtLeast("6.1") ? tg.BackButton : null;
const PANELS = [["toggle-calendar", "calendar"], ["toggle-filters", "filters"]];

function setPanel(buttonId, panelId, open) {
  document.getElementById(panelId).hidden = !open;
  document.getElementById(buttonId).setAttribute("aria-expanded", String(open));
  syncBackButton();
}

function syncBackButton() {
  if (!backButton) return;
  const needed = sheetStack.length || state.view !== "afisha" || PANELS.some(([, id]) => !document.getElementById(id).hidden);
  if (needed) backButton.show(); else backButton.hide();
}

if (backButton) {
  backButton.onClick(() => {
    if (sheetStack.length) closeSheet();
    else if (state.view === "themes" && state.openTheme) openTheme(null);
    else if (state.view !== "afisha") showView("afisha");
    else PANELS.forEach(([btn, id]) => setPanel(btn, id, false));
  });
}

function render() {
  syncBackButton();
  if (!state.data) return;
  renderFavBadge();
  if (state.view === "afisha") renderAfisha();
  else if (state.view === "themes") renderThemes();
  else if (state.view === "bars") renderBars();
  else renderFavs();
}

function showView(view) {
  state.view = view;
  for (const v of ["afisha", "themes", "bars", "fav"]) {
    document.getElementById(`view-${v}`).hidden = v !== view;
  }
  document.querySelectorAll("#tabbar button").forEach((b) => {
    const on = b.dataset.view === view;
    b.classList.toggle("active", on);
    if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  try {
    if (tg && tg.isVersionAtLeast && tg.isVersionAtLeast("7.7")) {
      if (view === "bars") tg.disableVerticalSwipes(); else tg.enableVerticalSwipes();
    }
  } catch (_) { /* старый клиент */ }
  window.scrollTo(0, 0);
  syncTelegramColors();
  render();
}

// Горизонтальная лента тем на ноутбуке: колесо мыши крутит её
// вбок, а ещё её можно тянуть мышью. На телефоне работает обычный свайп.
function enableMouseScroll(strip) {
  strip.addEventListener("wheel", (ev) => {
    if (strip.scrollWidth <= strip.clientWidth || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
    const max = strip.scrollWidth - strip.clientWidth;
    const atEdge = (ev.deltaY < 0 && strip.scrollLeft <= 0) || (ev.deltaY > 0 && strip.scrollLeft >= max - 1);
    if (atEdge) return; // лента докручена — дальше колесо листает страницу
    ev.preventDefault();
    strip.scrollLeft += ev.deltaY;
  }, { passive: false });

  let startX = 0, startLeft = 0, dragging = false, moved = false;
  strip.addEventListener("pointerdown", (ev) => {
    if (ev.pointerType !== "mouse" || ev.button !== 0) return;
    dragging = true; moved = false;
    startX = ev.clientX; startLeft = strip.scrollLeft;
  });
  strip.addEventListener("pointermove", (ev) => {
    if (!dragging) return;
    const dx = ev.clientX - startX;
    if (!moved && Math.abs(dx) < 5) return;
    if (!moved) { moved = true; strip.setPointerCapture(ev.pointerId); strip.classList.add("dragging"); }
    strip.scrollLeft = startLeft - dx;
  });
  const stop = () => { dragging = false; strip.classList.remove("dragging"); };
  strip.addEventListener("pointerup", stop);
  strip.addEventListener("pointercancel", stop);
  // После перетаскивания отпускание кнопки — не нажатие на тему.
  strip.addEventListener("click", (ev) => {
    if (moved) { ev.stopPropagation(); ev.preventDefault(); moved = false; }
  }, true);
}
enableMouseScroll(document.getElementById("theme-chips"));

document.getElementById("tabbar").addEventListener("click", (ev) => {
  const btn = ev.target.closest("button[data-view]");
  if (!btn) return;
  state.openTheme = null;
  showView(btn.dataset.view);
});

document.getElementById("periods").addEventListener("click", (ev) => {
  const btn = ev.target.closest("button[data-period]");
  if (!btn) return;
  state.period = btn.dataset.period;
  state.selectedDay = null;
  setPanel("toggle-calendar", "calendar", state.period === "30"); // «Месяц» — это календарь
  render();
});

document.getElementById("show-all").addEventListener("click", () => {
  state.period = "all";
  state.selectedDay = null;
  render();
});

document.getElementById("bars-mode").addEventListener("click", (ev) => {
  const btn = ev.target.closest("button[data-mode]");
  if (!btn) return;
  state.barsMode = btn.dataset.mode;
  render();
});

document.getElementById("send-favs").addEventListener("click", openSend);
document.getElementById("pick-all").addEventListener("click", () => {
  const keys = favGames().map(eventKey);
  if (keys.every((k) => !state.unpicked.has(k))) keys.forEach((k) => state.unpicked.add(k));
  else state.unpicked.clear();
  render();
});

document.getElementById("bar-search").addEventListener("input", (ev) => {
  state.barSearch = ev.target.value.trim().toLowerCase();
  render();
});
document.getElementById("bars-today").addEventListener("click", () => {
  state.barsToday = !state.barsToday;
  render();
});

document.getElementById("search").addEventListener("input", (ev) => {
  state.search = ev.target.value.trim().toLowerCase();
  render();
});

for (const [buttonId, panelId] of PANELS) {
  document.getElementById(buttonId).addEventListener("click", () =>
    setPanel(buttonId, panelId, document.getElementById(panelId).hidden));
}

function resetFilters() {
  state.orgs.clear();
  state.themes.clear();
  state.search = "";
  document.getElementById("search").value = "";
}
document.getElementById("reset-filters").addEventListener("click", () => { resetFilters(); render(); });

function shiftMonth(delta) {
  const m = state.viewMonth;
  state.viewMonth = new Date(m.getFullYear(), m.getMonth() + delta, 1);
  render();
}
document.getElementById("prev-month").addEventListener("click", () => shiftMonth(-1));
document.getElementById("next-month").addEventListener("click", () => shiftMonth(1));

async function load() {
  track("open");
  loadFavs(render);
  try {
    const response = await fetch("/api/events");
    if (!response.ok) throw new Error(response.status);
    state.data = await response.json();
  } catch (err) {
    document.getElementById("headline").textContent = "Не удалось загрузить расписание";
    document.getElementById("date-line").textContent = "Закройте приложение и откройте ещё раз.";
    document.getElementById("show-all").hidden = true;
    return;
  }
  const today = parseDate(state.data.today);
  state.viewMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  document.getElementById("calendar-month").textContent =
    capitalize(today.toLocaleDateString("ru", { month: "short" }).slice(0, 3));
  // Сегодня есть игры — открываем «сегодня», иначе — ближайшую неделю.
  state.period = state.data.events.some((e) => e.date === state.data.today) ? "today" : "7";
  render();
}

load();
