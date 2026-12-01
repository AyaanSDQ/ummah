import { supabase } from "./supabase-client.js";
import { icon } from "./icons.js?v=16";
import { TYPE_META, escapeHtml, timeText, sortTime, onItsDate, buildingFor, emptyCardHtml, emptyIllustration, animateRemove } from "./shared.js?v=38";
import { expandSeries, describeRule } from "./recurrence.js?v=5";
import { isVisible, lunchTagHtml } from "./lunch.js?v=1";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const BARS_PER_DAY = 3; // room in a day cell: up to three bars, or two bars and a "+N more" line
const SLIDE_MS = 260; // the month slide (app.css)
const STALE_MS = 20_000;
const DAY_EMPTY = ["Nothing planned", "No events on this day."];

const root = document.getElementById("calendar");
let today = new Date();

let viewYear = today.getFullYear();
let viewMonth = today.getMonth();
let selected = new Date(today.getFullYear(), today.getMonth(), today.getDate());
let view = "month"; // "month" | "agenda"
let slide = ""; // "next" | "prev": direction of the month change animation
let fx = ""; // what the person just did, for the next draw only: "day" (tapped a day), "view" (month/agenda), "month" (changed month)

// ── What is held ─────────────────────────────────────────────────────────
// One-off posts are kept per month, repeating posts in one list. `version` goes up every time the
// data may have changed; each held list remembers the version it was asked for under. A list from
// an older version stays on screen until its replacement arrives, and an answer to a question
// asked under an older version is thrown away, so a slow reply can never undo a newer one.
const months = new Map(); // "YYYY-M" -> { rows, version }
let series = null; // { rows, version }
let version = 1;
const pending = new Map(); // "what@version" -> the request under way
let failedMonth = ""; // the month on screen that could not be loaded
let refreshedAt = 0;
let connected = false; // the live connection has been up once
let drawn = ""; // the markup on screen
let slideStarted = 0;
let slideDirection = "";

const monthKey = (y, m) => `${y}-${m}`;
const viewKey = () => monthKey(viewYear, viewMonth);
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const sameDay = (a, b) => !!a && !!b && dayKey(a) === dayKey(b);
const startOfToday = () => new Date(today.getFullYear(), today.getMonth(), today.getDate());
const ready = () => months.has(viewKey()) && !!series;

// Coming back to the app (or getting the connection back) brings the calendar up to date; the
// phone may have been asleep for hours, and an installed app on iOS has no pull-to-refresh.
function refresh() {
  if (!started) return;
  followToday();
  version += 1;
  render(); // "today" may have moved
  load();
}

// After midnight the selection moves to the new day only if it was on today; someone looking at
// another day or month stays where they are.
function followToday() {
  const now = new Date();
  if (sameDay(now, today)) return;
  const following = sameDay(selected, today) && viewYear === today.getFullYear() && viewMonth === today.getMonth();
  today = now;
  if (!following) return;
  viewYear = today.getFullYear();
  viewMonth = today.getMonth();
  selected = startOfToday();
}

function init() {
  render();
  // Listening starts before the first load, so nothing posted in between is missed.
  supabase
    .channel("calendar-updates")
    .on("postgres_changes", { event: "*", schema: "public", table: "updates" }, (payload) => {
      postChanged(payload.eventType === "DELETE" ? { id: payload.old?.id, status: "deleted" } : payload.new);
    })
    .subscribe((status) => {
      if (status !== "SUBSCRIBED") return;
      if (connected) refresh(); // the live connection dropped and came back: catch up
      connected = true;
    });
  load();
}

// ── Loading ──────────────────────────────────────────────────────────────

// One request per question: asking again while it is under way shares the same answer.
function request(id, run) {
  let wait = pending.get(id);
  if (!wait) {
    wait = run().finally(() => pending.delete(id));
    pending.set(id, wait);
  }
  return wait;
}

// Brings the month on screen up to date.
async function load() {
  const year = viewYear;
  const month = viewMonth;
  const key = monthKey(year, month);
  const asked = version;
  const jobs = [];
  if (months.get(key)?.version !== asked) {
    jobs.push(request(`${key}@${asked}`, () => fetchMonth(year, month)).then((rows) => {
      if (rows && asked === version) months.set(key, { rows, version: asked });
      return !!rows;
    }));
  }
  if (series?.version !== asked) {
    jobs.push(request(`series@${asked}`, fetchSeries).then((rows) => {
      if (rows && asked === version) series = { rows, version: asked };
      return !!rows;
    }));
  }
  if (!jobs.length) return;
  const waiting = !ready();
  const ok = (await Promise.all(jobs)).every(Boolean);
  if (asked !== version || key !== viewKey()) return; // overtaken: the newer load draws
  if (ok) refreshedAt = Date.now();
  failedMonth = ok ? "" : key; // with something already held, a failure just leaves it on screen
  if (waiting && ready()) fx = "month"; // the loading placeholder gives way to the real month
  render();
}

// Both return null when the database could not be asked, which is not the same as "no events".
async function fetchMonth(year, month) {
  // A day either side: a post with no set time is stored at 12:00 UTC, which can fall just
  // outside the local month for readers far from UTC. onItsDate puts it back on its date.
  const { data, error } = await supabase
    .from("updates")
    .select("*")
    .not("event_time", "is", null)
    .neq("status", "deleted")
    .neq("type", "exec_meeting")
    .gte("event_time", new Date(year, month, 0).toISOString())
    .lt("event_time", new Date(year, month + 1, 2).toISOString())
    .order("event_time", { ascending: true });
  if (error) {
    console.error("Failed to load calendar", error);
    return null;
  }
  return (data || []).filter((r) => !r.recurrence).map(onItsDate).filter((r) => {
    const d = new Date(r.event_time);
    return d.getFullYear() === year && d.getMonth() === month;
  });
}

async function fetchSeries() {
  const { data, error } = await supabase
    .from("updates")
    .select("*")
    .not("recurrence", "is", null)
    .neq("status", "deleted")
    .neq("type", "exec_meeting");
  if (error) {
    console.error("Failed to load repeating posts", error);
    return null;
  }
  return data || [];
}

// ── Changes ──────────────────────────────────────────────────────────────

// Puts one created, edited, cancelled or deleted post in its place in what is held: it is taken
// out everywhere first, so it can never show twice or stay on its old date.
function applyPost(row) {
  for (const held of months.values()) held.rows = held.rows.filter((r) => r.id !== row.id);
  if (series) series.rows = series.rows.filter((r) => r.id !== row.id);
  if (row.status === "deleted" || row.type === "exec_meeting") return;
  if (row.recurrence) series?.rows.push(row);
  else if (row.event_time) {
    const post = onItsDate(row);
    const d = new Date(post.event_time);
    months.get(monthKey(d.getFullYear(), d.getMonth()))?.rows.push(post);
  }
}

// `row` is the post that changed, when known. Either way the database is then asked again.
function postChanged(row) {
  if (!started) return; // the first load will see it
  // A deleted event (or a whole deleted series) slides out first; every other change just redraws.
  const gone = row?.status === "deleted" ? [...root.querySelectorAll(`[data-update-id="${row.id}"], [data-update-id^="${row.id}@"]`)] : [];
  if (row?.id) applyPost(row);
  version += 1; // anything asked before now is out of date
  const settle = () => {
    render();
    load();
  };
  if (!gone.length) return settle();
  let left = gone.length;
  gone.forEach((el) => animateRemove(el, () => { if (--left === 0) settle(); }));
}

// ── Drawing ──────────────────────────────────────────────────────────────

// Every occurrence of every repeating post that falls in the month on screen.
function monthOccurrences() {
  const start = new Date(viewYear, viewMonth, 1);
  const end = new Date(viewYear, viewMonth + 1, 0);
  return (series?.rows || []).flatMap((row) => expandSeries(row, start, end));
}

// Time order; posts at the same moment keep a fixed order, so nothing swaps places on a refresh.
function inOrder(a, b) {
  return sortTime(a) - sortTime(b) || new Date(a.created_at) - new Date(b.created_at) || String(a.id).localeCompare(String(b.id));
}

// Nothing is shown until both lists are in, so a month appears whole instead of filling in.
function eventsByDay() {
  const map = new Map();
  if (!ready()) return map;
  const all = [...months.get(viewKey()).rows, ...monthOccurrences()].filter((u) => TYPE_META[u.type] && isVisible(u)).sort(inOrder);
  for (const u of all) {
    const k = dayKey(new Date(u.event_time));
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(u);
  }
  return map;
}

// The days that have events, in date order.
function daysWithEvents(byDay) {
  return [...byDay.entries()]
    .map(([key, list]) => { const [y, m, d] = key.split("-").map(Number); return { date: new Date(y, m, d), list }; })
    .sort((a, b) => a.date - b.date);
}

// One thin colour bar per event, in the colour of its type. Cancelled events
// are drawn as an outline so they read as "not happening" at a glance.
function barHtml(u) {
  const cancelled = u.status === "cancelled" ? " is-cancelled" : "";
  return `<span class="cal-bar${cancelled}" style="--c:var(--type-${u.type}-hero)"></span>`;
}

function barsHtml(events) {
  const over = events.length > BARS_PER_DAY;
  const shown = over ? BARS_PER_DAY - 1 : events.length;
  const more = over ? `<span class="cal-more">+${events.length - shown}<span class="cal-more-word"> more</span></span>` : "";
  return `<span class="cal-bars">${events.slice(0, shown).map(barHtml).join("")}${more}</span>`;
}

function render() {
  const byDay = eventsByDay();
  const html = `
    ${headHtml()}
    ${view === "month" ? monthHtml(byDay) : agendaHtml(byDay)}
  `;
  // Nothing visible changed (usually a background refresh): leave the page alone, so nothing
  // flickers, replays or loses focus.
  if (html === drawn && !fx && !slide) return;
  const focus = focusedControl();
  root.innerHTML = html;
  drawn = html;
  root.dataset.fx = fx; // CSS animates only what the person just changed, not a background refresh
  fx = "";
  const card = root.querySelector(".cal-card");
  if (slide) {
    slideStarted = performance.now();
    slideDirection = slide;
    card?.classList.add(`slide-${slide}`);
    slide = "";
  } else if (card && slideDirection && performance.now() - slideStarted < SLIDE_MS) {
    // The events arrived while the month was still sliding in: carry on from the same point.
    card.style.animationDelay = `-${Math.round(performance.now() - slideStarted)}ms`;
    card.classList.add(`slide-${slideDirection}`);
  }
  if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
}

// Redrawing replaces the buttons; this finds the same one again for keyboard users.
function focusedControl() {
  const el = document.activeElement;
  if (!el || !root.contains(el)) return "";
  if (el.dataset.day) return `[data-day="${el.dataset.day}"]`;
  if (el.dataset.gotoDay) return `[data-day="${el.dataset.gotoDay}"]`;
  const name = ["data-cal-prev", "data-cal-next", "data-view", "data-cal-retry"].find((a) => el.hasAttribute(a));
  return name ? `[${name}]` : "";
}

function headHtml() {
  const other = view === "month" ? "agenda" : "month";
  const viewIcon = view === "month" ? "i-list" : "i-calendar";
  const viewLabel = view === "month" ? "Show agenda" : "Show month";
  return `<div class="cal-head">
      <div class="cal-month"><span class="cal-year">${viewYear}</span><span class="cal-name">${MONTHS[viewMonth]}</span></div>
      <div class="cal-nav">
        <button type="button" class="btn cal-arrow cal-prev" data-cal-prev aria-label="Previous month">${icon("i-chev", { size: 16, stroke: 2.5 })}</button>
        <button type="button" class="btn cal-arrow cal-next" data-cal-next aria-label="Next month">${icon("i-chev", { size: 16, stroke: 2.5 })}</button>
        <button type="button" class="btn cal-view" data-view="${other}" aria-label="${viewLabel}">${icon(viewIcon, { size: 20, stroke: 2.3 })}</button>
      </div>
    </div>`;
}

function legendHtml() {
  return `<div class="cal-legend">${Object.entries(TYPE_META).map(([t, m]) => `<span><i style="background:var(--type-${t}-hero)"></i>${m.label}</span>`).join("")}</div>`;
}

const loadFailed = () => !ready() && failedMonth === viewKey();
const isLoading = () => !ready() && !loadFailed();

function failedHtml() {
  return `<div class="empty-card empty-calendar compact" role="alert">
    <div class="empty-art">${emptyIllustration()}</div>
    <div class="empty-title">Couldn't load events</div>
    <p class="empty-copy">Check your connection and try again.</p>
    <button type="button" class="btn btn-secondary empty-cta" data-cal-retry>Try again</button>
  </div>`;
}

function monthHtml(byDay) {
  const first = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  // Whole weeks only (4-6 rows). Every cell is the same size whatever is in it.
  const pad = `<span class="cal-day cal-pad" aria-hidden="true"><span class="cal-num"></span><span class="cal-bars"></span></span>`;
  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(pad);
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(viewYear, viewMonth, day);
    const events = byDay.get(dayKey(date)) || [];
    const lead = events.find((u) => u.status !== "cancelled") || events[0];
    const tint = lead ? ` style="--tint:var(--type-${lead.type}-hero)"` : "";
    const cls = ["cal-day", sameDay(date, today) ? "today" : "", sameDay(date, selected) ? "selected" : "", events.length ? "has" : ""].filter(Boolean).join(" ");
    const label = `${MONTHS[viewMonth]} ${day}` + (events.length ? `, ${events.map((u) => (timeText(u) ? `${u.title} at ${timeText(u)}` : u.title)).join("; ")}` : ", no events");
    cells.push(`<button type="button" class="${cls}"${tint} data-day="${day}" aria-label="${escapeHtml(label)}" ${sameDay(date, selected) ? 'aria-pressed="true"' : ""}><span class="cal-num">${day}</span>${barsHtml(events)}</button>`);
  }
  while (cells.length % 7 !== 0) cells.push(pad); // whole weeks only: no empty trailing row

  return `
    <div class="cal-card">
      <div class="cal-grid ${isLoading() ? "is-loading" : ""}">
        ${WEEKDAYS.map((d) => `<div class="cal-weekday">${d}</div>`).join("")}
        ${cells.join("")}
      </div>
      ${legendHtml()}
    </div>
    ${dayPanel(byDay)}`;
}

function dayEmptyHtml() {
  return `<div class="cal-empty"><b>${DAY_EMPTY[0]}</b><span>${DAY_EMPTY[1]}</span></div>`;
}

function dayPanel(byDay) {
  if (!selected) return monthPanel(byDay);
  const events = byDay.get(dayKey(selected)) || [];
  const title = selected.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  let body;
  if (loadFailed()) body = failedHtml();
  else if (isLoading()) body = `<div class="cal-loading-msg" aria-hidden="true">${dayEmptyHtml()}</div>`;
  else if (events.length) body = events.map(eventCard).join("");
  else body = `${dayEmptyHtml()}${nextEventHint(byDay)}`;
  return `<section class="cal-panel">
    <div class="cal-panel-head">
      <div class="cal-panel-title">${escapeHtml(title)}</div>
    </div>
    ${body}
  </section>`;
}

// Loading placeholder: the real empty-message card with its text made invisible
// (shimmer instead), so it is exactly as tall as the message that replaces it.
function loadingMessage(text, copy = "") {
  return `<div class="cal-loading-msg" aria-hidden="true">${emptyCardHtml("calendar", text, copy, { compact: true })}</div>`;
}

// The empty-message cards under the calendar (same card as the empty Updates page).
const monthEmpty = () => [`Nothing in ${MONTHS[viewMonth]} yet`, "New events show up here as soon as they're posted."];

// Shown when no day is selected (e.g. after changing month): everything in the month.
function monthPanel(byDay) {
  const days = daysWithEvents(byDay);
  let body;
  if (loadFailed()) body = failedHtml();
  else if (isLoading()) body = loadingMessage(...monthEmpty());
  else if (!days.length) body = emptyCardHtml("calendar", ...monthEmpty(), { compact: true });
  else body = days.map(({ date, list }) => {
    const label = date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    return `<div class="cal-panel-label">${escapeHtml(label)}</div>${list.map(eventCard).join("")}`;
  }).join("");
  return `<section class="cal-panel">
    <div class="cal-panel-head">
      <div class="cal-panel-title">${MONTHS[viewMonth]}</div>
    </div>
    ${body}
  </section>`;
}

// Every event this month, grouped by day, in time order.
function agendaHtml(byDay) {
  if (loadFailed()) return `${legendHtml()}${failedHtml()}`;
  if (isLoading()) return `${legendHtml()}<div class="skeleton skeleton-line"></div><div class="skeleton skeleton-line"></div>`;
  const days = daysWithEvents(byDay);
  if (!days.length) {
    return `${legendHtml()}${emptyCardHtml("calendar", ...monthEmpty(), { compact: true })}`;
  }
  return `${legendHtml()}${days.map(({ date, list }) => {
    const title = date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    return `<div class="section-heading cal-panel-heading"><div class="label">${escapeHtml(title)}</div></div>${list.map(eventCard).join("")}`;
  }).join("")}`;
}

// When a day is empty, point to the next day this month that has something on.
function nextEventHint(byDay) {
  const best = daysWithEvents(byDay).find((d) => d.date > selected);
  if (!best) return "";
  const first = best.list[0];
  const when = [best.date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }), timeText(first)].filter(Boolean).join(" · ");
  return `<button type="button" class="cal-next-hint" data-goto-day="${best.date.getDate()}">
    <span class="cal-next-text"><small>Next up</small><b>${escapeHtml(first.title)}</b><span class="cal-next-when">${escapeHtml(when)}</span></span>
    ${icon("i-chev", { size: 18 })}
  </button>`;
}

function eventCard(u) {
  const meta = TYPE_META[u.type];
  const cancelled = u.status === "cancelled";
  const date = escapeHtml(new Date(u.event_time).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }));
  const time = escapeHtml(timeText(u));
  return `<article class="cal-ev${cancelled ? " is-cancelled" : ""}" style="--c:var(--type-${u.type}-hero)" data-update-id="${u.id}">
    <div class="cal-ev-kicker"><span class="type-pill"><i></i>${meta.label}</span>${lunchTagHtml(u)}${u.is_occurrence ? `<span class="rec-mark" title="${escapeHtml(describeRule(u.recurrence))}">${icon("i-repeat", { size: 12 })}${escapeHtml(describeRule(u.recurrence).split(" · ")[0])}</span>` : ""}</div>
    <h3 class="cal-ev-title">${escapeHtml(u.title)}</h3>
    <div class="cal-ev-when${time ? "" : " is-date"}">${time ? `<b>${time}</b><small>${date}</small>` : `<b>${date}</b>`}</div>
    ${cancelled ? `<div class="cal-ev-cancel">Cancelled${u.cancel_reason ? `: ${escapeHtml(u.cancel_reason)}` : ""}</div>` : ""}
    ${u.location ? `<div class="cal-ev-place">${icon("i-pin", { size: 15 })}<span>${escapeHtml(u.location)}${buildingFor(u.location) ? `<small>Building ${buildingFor(u.location)}</small>` : ""}</span></div>` : ""}
    ${u.body ? `<p class="cal-ev-notes">${escapeHtml(u.body)}</p>` : ""}
  </article>`;
}

// ── Moving around ────────────────────────────────────────────────────────

function shiftMonth(delta) {
  slide = delta > 0 ? "next" : "prev";
  fx = "month";
  failedMonth = "";
  const d = new Date(viewYear, viewMonth + delta, 1);
  viewYear = d.getFullYear();
  viewMonth = d.getMonth();
  // current month: today is selected; any other month starts with no day selected
  selected = sameMonth(d, today) ? startOfToday() : null;
  render();
  load();
}

function sameMonth(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

function selectDay(day) {
  selected = new Date(viewYear, viewMonth, day);
  fx = "day";
  render();
}

root.addEventListener("click", (e) => {
  const seg = e.target.closest("[data-view]");
  if (seg) {
    view = seg.dataset.view;
    fx = "view";
    return render();
  }
  if (e.target.closest("[data-cal-prev]")) return shiftMonth(-1);
  if (e.target.closest("[data-cal-next]")) return shiftMonth(1);
  if (e.target.closest("[data-cal-retry]")) {
    failedMonth = "";
    render();
    return load();
  }
  const goto = e.target.closest("[data-goto-day]");
  if (goto) return selectDay(Number(goto.dataset.gotoDay));
  const day = e.target.closest("[data-day]");
  if (day) selectDay(Number(day.dataset.day));
});

// Swipe the month card left / right to change month (phones).
let touchX = null, touchY = null;
root.addEventListener("touchstart", (e) => {
  if (!e.target.closest(".cal-card")) { touchX = null; return; }
  touchX = e.touches[0].clientX;
  touchY = e.touches[0].clientY;
}, { passive: true });
root.addEventListener("touchend", (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  const dy = e.changedTouches[0].clientY - touchY;
  touchX = null;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) shiftMonth(dx < 0 ? 1 : -1);
}, { passive: true });

// ── Starting, and staying current (last, so everything above exists) ─────

// The calendar sits in the same document as the Updates page (see nav.js), so it can load in the
// background and be ready the moment its tab is tapped. It starts shortly after the page shows,
// or at once if it is the section being opened.
let started = false;
function start() {
  if (started) return;
  started = true;
  init();
}
document.addEventListener("panelshow", (e) => {
  if (e.detail.name !== "calendar") return;
  if (!started) start();
  else if (Date.now() - refreshedAt > STALE_MS) refresh();
});
if (document.body.dataset.panel === "calendar") start();
else (window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 2500 }) : (f) => setTimeout(f, 900))(start);

document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(); });
window.addEventListener("pageshow", (e) => { if (e.persisted) refresh(); });
window.addEventListener("online", refresh);
// A different lunch picked in Settings: redraw with the prayers that now apply.
document.addEventListener("lunchchange", () => { if (started) render(); });
// A post made, changed or deleted on this device (the admin screens), without waiting to hear it back.
document.addEventListener("postschanged", (e) => postChanged(e.detail?.row));
