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

// Темы: короткое имя, цвет плитки (белый текст на нём читается, контраст ≥ 4.5)
// и значок. Порядок — приоритет: у игры с несколькими темами полоска
// карточки берёт первую, самую конкретную.
const ICONS = {
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
  film: "M4 4h16v16H4zM8 4v16M16 4v16M4 9h4M4 15h4M16 9h4M16 15h4",
  note: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  tv: "M3 7h18v12H3zM8 3l4 4 4-4",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  smile: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 14s1.5 2 4 2 4-2 4-2M9 9.5h.01M15 9.5h.01",
  ball: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5l3.8 2.8-1.5 4.4H9.7l-1.5-4.4zM12 3v4.5M21 10.3h-5.2M3 10.3h5.2M9.7 14.7L7 19.5M14.3 14.7l2.7 4.8",
  flame: "M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-1-5.5.5-8z",
  pad: "M6 8h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-2a4 4 0 0 1 4-4zM7 10.5v3M5.5 12h3M15 12h.01M17.5 11h.01",
  dots: "M5 12h.01M12 12h.01M19 12h.01",
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  share: "M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12M7 8l5-5 5 5",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  moon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z",
  auto: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  close: "M6 6l12 12M18 6L6 18",
};
const THEME_INFO = [
  ["Аниме", "Аниме", "#be185d", "star"],
  ["Дорамы", "Дорамы", "#e11d48", "tv"],
  ["Детективы", "Детективы", "#475569", "search"],
  ["Мемы", "Мемы", "#a16207", "smile"],
  ["Футбол", "Футбол", "#15803d", "ball"],
  ["18+", "18+", "#9f1239", "flame"],
  ["Видеоигры", "Видеоигры", "#2563eb", "pad"],
  ["Музыка", "Музыка", "#5b3fd6", "note"],
  ["Кино, музыка, сериалы, мультфильмы", "Кино и сериалы", "#c2410c", "film"],
  ["Классика / обо всём", "Классика", "#0f7a5c", "bulb"],
  ["Прочее", "Разное", "#6b6876", "dots"],
];
const THEMES = new Map(THEME_INFO.map(([name, short, color, icon], i) =>
  [name, { name, short, color, icon, order: i }]));
const themeInfo = (name) => THEMES.get(name) || { name, short: name, color: "#6b6876", icon: "dots", order: 99 };
const mainTheme = (e) => e.themes.map(themeInfo).sort((a, b) => a.order - b.order)[0] || themeInfo("Прочее");

const state = {
  data: null,
  view: "afisha",
  period: "7",          // today | 3 | 7 | 14 | all
  selectedDay: null,    // "YYYY-MM-DD" — выбран день в календаре
  search: "",
  orgs: new Set(),      // пусто — все организаторы
  bar: null,            // показывать только игры этого бара (из карты)
  themes: new Set(),
  viewMonth: null,      // Date: первое число показываемого месяца
  favs: new Set(),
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

function applyColorScheme() {
  const dark = schemePref === "dark" || (schemePref === "auto" && systemIsDark());
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  try {
    if (tg && tg.isVersionAtLeast && tg.isVersionAtLeast("6.1")) {
      tg.setHeaderColor(bg);
      tg.setBackgroundColor(bg);
    }
  } catch (_) { /* старый клиент Telegram — оставляем его цвета */ }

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

function shareGame(e) {
  const when = `${capitalize(WD_FULL[weekday(e.date)])}, ${dayMonth(e.date)}${e.time ? `, ${e.time}` : ""}`;
  const text = [`${e.source} — ${e.title}`, `🗓 ${when}`, `📍 ${e.place}`, e.price ? `💳 ${e.price}` : null]
    .filter(Boolean).join("\n");
  const url = e.url || BOT_LINK;
  const link = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  if (tg && tg.openTelegramLink && tg.isVersionAtLeast && tg.isVersionAtLeast("6.1")) {
    tg.openTelegramLink(link);
  } else if (navigator.share) {
    navigator.share({ text, url }).catch(() => {});
  } else {
    window.open(link, "_blank", "noopener");
  }
}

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
  if (state.favs.has(key)) state.favs.delete(key); else state.favs.add(key);
  if (tg && tg.HapticFeedback) tg.HapticFeedback.selectionChanged();
  saveFavs();
  render();
}

// --- фильтрация ------------------------------------------------------------

function matchesBase(e) {
  if (state.bar && e.bar !== state.bar) return false;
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

// --- Афиша -----------------------------------------------------------------

function renderHeader(visibleCount) {
  const today = state.data.today;
  const [from, to] = dateRange();
  let headline, line;
  if (from === to) {
    const when = from === today ? "сегодня" : from === addDays(today, 1) ? "завтра" : dayMonth(from);
    headline = `Куда идём ${when}?`;
    line = `${capitalize(WD_FULL[weekday(from)])}, ${dayMonth(from)}`;
  } else if (state.period === "all") {
    headline = "Все игры";
    const last = state.data.events.length ? state.data.events[state.data.events.length - 1].date : today;
    line = `${dayMonth(today)} – ${dayMonth(last)}`;
  } else {
    headline = state.period === "7" ? "Куда идём на неделе?" : "Куда идём на днях?";
    line = `${dayMonth(from)} – ${dayMonth(to)}`;
  }
  document.getElementById("headline").textContent = headline;
  document.getElementById("date-line").textContent = `${line} · ${gamesWord(visibleCount)}`;
}

function tileButton(info, count, active, onclick) {
  return el("button", {
    class: "tile" + (active ? " active" : ""), type: "button", style: `--c:${info.color}`,
    "aria-pressed": String(active), onclick,
  },
  el("span", { class: "ico" }, icon(info.icon)),
  el("span", { class: "name" }, info.short),
  el("span", { class: "cnt" }, gamesWord(count)));
}

function renderTiles(base) {
  const range = dateRange();
  const counts = new Map();
  for (const e of base) {
    if (!inRange(e, range)) continue;
    for (const t of e.themes) counts.set(t, (counts.get(t) || 0) + 1);
  }
  for (const t of state.themes) if (!counts.has(t)) counts.set(t, 0);
  // Выбранные плитки — первыми, чтобы не прятались за краем ленты.
  const items = [...counts].sort((a, b) =>
    state.themes.has(b[0]) - state.themes.has(a[0]) ||
    (a[0] === "Прочее") - (b[0] === "Прочее") || b[1] - a[1] || themeInfo(a[0]).order - themeInfo(b[0]).order);
  const box = document.getElementById("tiles");
  box.classList.toggle("has-active", state.themes.size > 0);
  box.replaceChildren(...items.map(([name, n]) => tileButton(themeInfo(name), n, state.themes.has(name), () => {
    if (state.themes.has(name)) state.themes.delete(name); else state.themes.add(name);
    render();
  })));
}

function renderCalendar(filtered) {
  const grid = document.getElementById("cal-grid");
  const counts = {};
  for (const e of filtered) counts[e.date] = (counts[e.date] || 0) + 1;

  const today = state.data.today;
  const [from, to] = dateRange();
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
    const n = counts[iso] || 0;
    const past = iso < today;
    const cls = ["day", past ? "past" : n ? "has" : "empty"];
    if (iso === today) cls.push("today");
    if (state.selectedDay === iso) cls.push("selected");
    else if (!state.selectedDay && iso >= from && iso <= to && n) cls.push("in-range");

    const btn = el("button", { class: cls.join(" "), type: "button" },
      el("span", { class: "n" }, d), el("span", { class: "c" }, n || ""));
    if (!past && n) {
      btn.addEventListener("click", () => {
        state.selectedDay = state.selectedDay === iso ? null : iso;
        render();
      });
    } else {
      btn.disabled = true;
    }
    grid.append(btn);
  }

  document.querySelectorAll("#periods button").forEach((b) => {
    b.classList.toggle("active", !state.selectedDay && b.dataset.period === state.period);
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

function gameCard(e) {
  const th = mainTheme(e);
  const fav = state.favs.has(eventKey(e));
  return el("article", { class: "game" },
    el("div", { class: "band", style: `--c:${th.color}` },
      el("span", { class: "time" }, e.time || "—"),
      el("span", { class: "th" }, th.short)),
    el("div", { class: "body" },
      el("div", { class: "title" }, e.title),
      el("div", { class: "meta", style: `--org:${orgColor(e.source)}` },
        el("span", { class: "dot" }), el("span", { class: "org" }, e.source), " · ", e.place),
      (e.price || e.url) ? el("div", { class: "foot" },
        el("span", { class: "price" }, e.price || ""),
        e.url ? el("button", { class: "go", type: "button", onclick: () => openLink(e.url) }, "Записаться →") : null,
      ) : null),
    el("div", { class: "actions" },
      el("button", {
        class: "fav", type: "button", "aria-pressed": String(fav),
        "aria-label": fav ? "Убрать из избранного" : "В избранное", onclick: () => toggleFav(e),
      }, icon("heart", 20)),
      el("button", {
        class: "share", type: "button", "aria-label": "Поделиться игрой", onclick: () => shareGame(e),
      }, icon("share", 20))));
}

function dayHeader(iso, count) {
  const today = state.data.today;
  const rel = iso === today ? "сегодня" : iso === addDays(today, 1) ? "завтра" : WD_FULL[weekday(iso)];
  return el("div", { class: "day-head" },
    el("h2", {}, `${rel}, ${dayMonth(iso)}`),
    el("span", { class: "count" }, gamesWord(count)));
}

function gamesByDay(games, emptyText) {
  if (!games.length) return [el("p", { class: "empty-state" }, emptyText)];
  const byDay = new Map();
  for (const e of games) {
    if (!byDay.has(e.date)) byDay.set(e.date, []);
    byDay.get(e.date).push(e);
  }
  const nodes = [];
  for (const [iso, list] of [...byDay].sort((a, b) => a[0].localeCompare(b[0]))) {
    list.sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
    nodes.push(dayHeader(iso, list.length), ...list.map(gameCard));
  }
  return nodes;
}

function renderAfisha() {
  const base = state.data.events.filter(matchesBase);
  const filtered = base.filter(matchesTheme);
  const range = dateRange();
  const visible = filtered.filter((e) => inRange(e, range));
  renderHeader(visible.length);
  renderTiles(base);
  renderCalendar(filtered);
  renderOrgChips();
  const barBox = document.getElementById("bar-filter");
  barBox.hidden = !state.bar;
  if (state.bar) {
    barBox.replaceChildren(el("button", {
      type: "button", "aria-label": `Убрать фильтр: ${state.bar}`,
      onclick: () => { state.bar = null; render(); },
    }, icon("pin", 16), state.bar, icon("close", 16)));
  }
  document.getElementById("list").replaceChildren(...gamesByDay(visible, "Под эти условия игр не нашлось."));
}

// --- Темы, Бары, Избранное ---------------------------------------------------

function renderThemes() {
  const counts = new Map();
  for (const e of state.data.events) for (const t of e.themes) counts.set(t, (counts.get(t) || 0) + 1);
  const items = [...counts].sort((a, b) =>
    (a[0] === "Прочее") - (b[0] === "Прочее") || b[1] - a[1]);
  document.getElementById("theme-grid").replaceChildren(...items.map(([name, n]) =>
    tileButton(themeInfo(name), n, false, () => {
      state.themes = new Set([name]);
      state.period = "all";
      state.selectedDay = null;
      showView("afisha");
    })));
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

function barPopup(bar) {
  const next = bar.next;
  return el("div", { class: "popup" },
    el("div", { class: "name" }, bar.name),
    bar.address ? el("div", { class: "addr" }, bar.address) : null,
    el("div", { class: "next" }, `${gamesWord(bar.games.length)} · ближайшая `,
      el("b", {}, `${dayMonth(next.date)}${next.time ? `, ${next.time}` : ""}`)),
    el("div", { class: "row" },
      el("button", { class: "primary", type: "button", onclick: () => showBarGames(bar.name) }, "Игры здесь"),
      el("button", { class: "secondary", type: "button", onclick: () => open2gis(bar) }, "2GIS")));
}

function open2gis(bar) {
  const query = bar.address ? `${bar.name}, ${bar.address}` : bar.name;
  openLink(`https://2gis.kz/astana/search/${encodeURIComponent(query)}`);
}

function showBarGames(name) {
  state.bar = name;
  state.period = "all";
  state.selectedDay = null;
  showView("afisha");
}

async function renderMap(list) {
  const box = document.getElementById("map");
  if (mapState.failed) return;
  try {
    await loadLeaflet();
  } catch (_) {
    mapState.failed = true;
    box.replaceChildren(el("div", { class: "map-note" }, "Карта не загрузилась. Список баров — ниже."));
    return;
  }
  const L = window.L;
  if (!mapState.map) {
    mapState.map = L.map(box, { zoomControl: false, attributionControl: true }).setView(ASTANA, 12);
    L.control.zoom({ position: "bottomright" }).addTo(mapState.map);
    mapState.layer = L.layerGroup().addTo(mapState.map);
  }
  setMapTiles();
  mapState.map.invalidateSize();

  mapState.layer.clearLayers();
  mapState.markers.clear();
  const points = [];
  for (const bar of list) {
    if (bar.lat == null) continue;
    const pin = el("div", { class: "pin" }, el("span", {}, bar.games.length));
    const marker = L.marker([bar.lat, bar.lon], {
      icon: L.divIcon({ html: pin, className: "", iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -30] }),
      title: bar.name, alt: bar.name, keyboard: true,
    }).bindPopup(() => barPopup(bar), { closeButton: true, autoPanPadding: [20, 20] });
    marker.addTo(mapState.layer);
    mapState.markers.set(bar.name, marker);
    points.push([bar.lat, bar.lon]);
  }
  if (points.length && !mapState.fitted) {
    mapState.map.fitBounds(points, { padding: [30, 30], maxZoom: 14 });
    mapState.fitted = true;
  }
}

function focusBar(name) {
  const marker = mapState.markers.get(name);
  if (!marker) return;
  document.getElementById("map").scrollIntoView({ behavior: "smooth", block: "start" });
  mapState.map.flyTo(marker.getLatLng(), 15, { duration: 0.6 });
  marker.openPopup();
}

function renderBars() {
  const bars = new Map();
  for (const e of state.data.events) {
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
  document.getElementById("bars-line").textContent =
    `${list.length} ${plural(list.length, "место", "места", "мест")} с играми`;
  document.getElementById("bars").replaceChildren(...list.map((bar) => {
    const onMap = bar.lat != null;
    return el("div", { class: "bar-item" + (onMap ? "" : " no-geo") },
      el("div", {
        class: "body", role: onMap ? "button" : null, tabindex: onMap ? "0" : null,
        onclick: onMap ? () => focusBar(bar.name) : null,
      },
        el("div", { class: "name" }, bar.name),
        bar.address ? el("div", { class: "addr" }, bar.address) : null,
        el("div", { class: "next" }, `${gamesWord(bar.games.length)} · ближайшая `,
          el("b", {}, `${dayMonth(bar.next.date)}${bar.next.time ? `, ${bar.next.time}` : ""}`))),
      el("button", { class: "map-btn", type: "button", onclick: () => showBarGames(bar.name) }, "Игры"));
  }));
  renderMap(list);
}

function renderFavs() {
  const games = state.data.events.filter((e) => state.favs.has(eventKey(e)));
  document.getElementById("fav-list").replaceChildren(...gamesByDay(games,
    "Пока пусто. Нажмите на сердечко у игры в афише — она появится здесь."));
}

// --- общее -------------------------------------------------------------------

// Кнопка «Назад» в шапке Telegram: с вкладок Темы/Бары/Избранное возвращает
// в Афишу, в Афише — закрывает открытый календарь или фильтр.
const backButton = tg && tg.BackButton && tg.isVersionAtLeast && tg.isVersionAtLeast("6.1") ? tg.BackButton : null;
const PANELS = [["toggle-calendar", "calendar"], ["toggle-filters", "filters"]];

function setPanel(buttonId, panelId, open) {
  document.getElementById(panelId).hidden = !open;
  document.getElementById(buttonId).setAttribute("aria-expanded", String(open));
  syncBackButton();
}

function syncBackButton() {
  if (!backButton) return;
  const needed = state.view !== "afisha" || PANELS.some(([, id]) => !document.getElementById(id).hidden);
  if (needed) backButton.show(); else backButton.hide();
}

if (backButton) {
  backButton.onClick(() => {
    if (state.view !== "afisha") showView("afisha");
    else PANELS.forEach(([btn, id]) => setPanel(btn, id, false));
  });
}

function render() {
  syncBackButton();
  if (!state.data) return;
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
  render();
}

// Горизонтальные ленты (темы, периоды) на ноутбуке: колесо мыши крутит их
// вбок, а ещё их можно тянуть мышью. На телефоне работает обычный свайп.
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
  // После перетаскивания отпускание кнопки — не нажатие на плитку.
  strip.addEventListener("click", (ev) => {
    if (moved) { ev.stopPropagation(); ev.preventDefault(); moved = false; }
  }, true);
}
enableMouseScroll(document.getElementById("tiles"));
enableMouseScroll(document.getElementById("periods"));

document.getElementById("tabbar").addEventListener("click", (ev) => {
  const btn = ev.target.closest("button[data-view]");
  if (btn) showView(btn.dataset.view);
});

document.getElementById("periods").addEventListener("click", (ev) => {
  const btn = ev.target.closest("button[data-period]");
  if (!btn) return;
  state.period = btn.dataset.period;
  state.selectedDay = null;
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

document.getElementById("reset-filters").addEventListener("click", () => {
  state.orgs.clear();
  state.themes.clear();
  state.bar = null;
  state.search = "";
  document.getElementById("search").value = "";
  render();
});

function shiftMonth(delta) {
  const m = state.viewMonth;
  state.viewMonth = new Date(m.getFullYear(), m.getMonth() + delta, 1);
  render();
}
document.getElementById("prev-month").addEventListener("click", () => shiftMonth(-1));
document.getElementById("next-month").addEventListener("click", () => shiftMonth(1));

async function load() {
  loadFavs(render);
  try {
    const response = await fetch("/api/events");
    if (!response.ok) throw new Error(response.status);
    state.data = await response.json();
  } catch (err) {
    document.getElementById("date-line").textContent = "Не удалось загрузить расписание. Попробуйте открыть ещё раз.";
    return;
  }
  const today = parseDate(state.data.today);
  state.viewMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  // Сегодня есть игры — открываем «сегодня», иначе — ближайшую неделю.
  state.period = state.data.events.some((e) => e.date === state.data.today) ? "today" : "7";
  render();
}

load();
