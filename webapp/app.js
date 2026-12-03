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

const state = {
  data: null,
  period: "7",          // today | 3 | 7 | 14 | all
  selectedDay: null,    // "YYYY-MM-DD" — выбран день в календаре
  search: "",
  orgs: new Set(),      // пусто — все организаторы
  themes: new Set(),
  viewMonth: null,      // Date: первое число показываемого месяца
};

// --- утилиты ---------------------------------------------------------------

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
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

const parseDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const isoDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (iso, n) => { const d = parseDate(iso); d.setDate(d.getDate() + n); return isoDate(d); };
const weekday = (iso) => (parseDate(iso).getDay() + 6) % 7; // 0 = понедельник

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

// --- фильтрация ------------------------------------------------------------

function matchesFilters(e) {
  if (state.orgs.size && !state.orgs.has(e.source)) return false;
  if (state.themes.size && !e.themes.some((t) => state.themes.has(t))) return false;
  if (state.search) {
    const hay = `${e.title} ${e.source} ${e.place}`.toLowerCase();
    if (!state.search.split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

function dateRange() {
  const today = state.data.today;
  if (state.selectedDay) return [state.selectedDay, state.selectedDay];
  if (state.period === "today") return [today, today];
  if (state.period === "all") return [today, "9999-12-31"];
  return [today, addDays(today, Number(state.period) - 1)];
}

// --- отрисовка -------------------------------------------------------------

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

  grid.replaceChildren(...WD_SHORT.map((w, i) => el("div", { class: "cal-wd" + (i >= 5 ? " weekend" : "") }, w)));
  const first = isoDate(month);
  for (let i = 0; i < weekday(first); i++) grid.append(el("div"));

  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = isoDate(new Date(month.getFullYear(), month.getMonth(), d));
    const n = counts[iso] || 0;
    const past = iso < today;
    const cls = ["day"];
    if (past) cls.push("past");
    else if (!n) cls.push("empty");
    else cls.push("has");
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

function renderChips(containerId, items, selected, withColor) {
  const box = document.getElementById(containerId);
  box.replaceChildren(...items.map(([name, count]) => {
    const chip = el("button", { class: "chip" + (selected.has(name) ? " active" : ""), type: "button" },
      withColor ? el("span", { class: "dot", style: `background:${orgColor(name)}` }) : null,
      name, el("span", { class: "cnt" }, count));
    chip.addEventListener("click", () => {
      if (selected.has(name)) selected.delete(name); else selected.add(name);
      render();
    });
    return chip;
  }));
}

function renderFilters() {
  const orgCount = {}, themeCount = {};
  for (const e of state.data.events) {
    orgCount[e.source] = (orgCount[e.source] || 0) + 1;
    for (const t of e.themes) themeCount[t] = (themeCount[t] || 0) + 1;
  }
  const orgs = Object.entries(orgCount).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const themes = state.data.themes.filter((t) => themeCount[t]).map((t) => [t, themeCount[t]]);
  renderChips("org-chips", orgs, state.orgs, true);
  renderChips("theme-chips", themes, state.themes, false);

  const active = state.orgs.size + state.themes.size;
  const badge = document.getElementById("filter-count");
  badge.hidden = !active;
  badge.textContent = active;
}

function gameCard(e) {
  const color = orgColor(e.source);
  const meta = el("div", { class: "meta" },
    el("span", { class: "dot" }), el("span", { class: "org" }, e.source), " · ", e.place,
    e.price ? ` · ${e.price}` : "");
  const tags = e.themes.filter((t) => t !== "Прочее");
  return el("article", { class: "game", style: `--org:${color}` },
    el("div", { class: "time" }, e.time || "—"),
    el("div", {},
      el("div", { class: "title" }, e.title),
      meta,
      tags.length ? el("div", { class: "tags" }, ...tags.map((t) => el("span", { class: "tag" }, t))) : null,
      e.url ? el("button", { class: "go", type: "button", onclick: () => openLink(e.url) }, "Записаться") : null,
    ));
}

function dayHeader(iso, count) {
  const d = parseDate(iso);
  const today = state.data.today;
  const rel = iso === today ? "сегодня" : iso === addDays(today, 1) ? "завтра" : null;
  return el("div", { class: "day-head" },
    el("span", { class: "big" }, d.getDate()),
    el("span", {}, `${MONTHS_GEN[d.getMonth()]}, ${WD_SHORT[weekday(iso)]}`),
    rel ? el("span", { class: "rel" }, rel) : null,
    el("span", { class: "count" }, gamesWord(count)));
}

function renderList(filtered) {
  const [from, to] = dateRange();
  const visible = filtered.filter((e) => e.date >= from && e.date <= to);
  const list = document.getElementById("list");
  if (!visible.length) {
    list.replaceChildren(el("p", { class: "empty-state" }, "Под эти условия игр не нашлось."));
    return;
  }
  const byDay = new Map();
  for (const e of visible) {
    if (!byDay.has(e.date)) byDay.set(e.date, []);
    byDay.get(e.date).push(e);
  }
  const nodes = [];
  for (const [iso, games] of byDay) {
    games.sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
    nodes.push(dayHeader(iso, games.length), ...games.map(gameCard));
  }
  list.replaceChildren(...nodes);
}

function render() {
  const filtered = state.data.events.filter(matchesFilters);
  renderCalendar(filtered);
  renderFilters();
  renderList(filtered);
}

// --- события и загрузка ----------------------------------------------------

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

document.getElementById("reset-filters").addEventListener("click", () => {
  state.orgs.clear();
  state.themes.clear();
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
  const summary = document.getElementById("summary");
  try {
    const response = await fetch("/api/events");
    if (!response.ok) throw new Error(response.status);
    state.data = await response.json();
  } catch (err) {
    summary.textContent = "Не удалось загрузить расписание. Попробуйте открыть ещё раз.";
    return;
  }
  const today = parseDate(state.data.today);
  state.viewMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const venues = new Set(state.data.events.map((e) => e.venue)).size;
  summary.textContent = `${gamesWord(state.data.events.length)} в ${venues} ${plural(venues, "баре", "барах", "барах")}`;
  render();
}

load();
