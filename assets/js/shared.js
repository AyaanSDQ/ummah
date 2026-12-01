import { icon } from "./icons.js?v=16";

// Per-type presentation, matching design-reference §15 accent table.
export const TYPE_META = {
  prayer: { label: "Prayer", iconId: "i-minaret" },
  social: { label: "Social", iconId: "i-users" },
  announcement: { label: "Announcement", iconId: "i-mega" },
};

// Smoothly removes a card: it fades and slides, then the gap closes. Honours
// "reduce motion". onDone runs once the element is gone from the page.
export function animateRemove(el, onDone) {
  if (!el || el.classList.contains("realtime-removing")) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.remove();
    onDone?.();
    return;
  }
  el.style.maxHeight = `${el.getBoundingClientRect().height}px`;
  el.classList.add("realtime-removing");
  void el.offsetHeight; // commit the starting height so the collapse animates
  requestAnimationFrame(() => el.classList.add("collapsing"));

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    el.remove();
    onDone?.();
  };
  el.addEventListener("transitionend", (e) => { if (e.target === el && e.propertyName === "max-height") finish(); });
  setTimeout(finish, 650); // fallback if transitionend never fires
}

// ── Motion helpers ───────────────────────────────────────────────────────
// The app's one entrance is a short fade-up (the "enter" animation in app.css). These replay it on
// something that was just added or changed. "Reduce motion" is handled in the CSS.

// Replays an entrance on one element ("anim-in": fade up; "anim-refresh": a quick fade for a card
// that was updated where it sits).
export function playEnter(el, cls = "anim-in") {
  if (!el) return;
  el.classList.remove("anim-in", "anim-refresh");
  void el.offsetWidth; // restart the animation if it is already running
  el.classList.add(cls);
  el.addEventListener("animationend", () => { el.classList.remove(cls); el.style.removeProperty("--d"); }, { once: true });
}

// Runs a change to the page, then fades in every post card that was not there before it (a new post,
// or the next page of "Earlier"), a little apart so a batch ripples in instead of popping.
export function revealNew(change) {
  const before = new Set([...document.querySelectorAll("[data-update-id]")].map((n) => n.dataset.updateId));
  change();
  let i = 0;
  for (const n of document.querySelectorAll("[data-update-id]")) {
    if (before.has(n.dataset.updateId)) continue;
    n.style.setProperty("--d", `${Math.min(i++, 6) * 45}ms`);
    playEnter(n);
  }
}

// Replaces a card with fresh markup (a post edited, pinned or cancelled) and fades the new card in.
export function swapCard(el, html) {
  const prev = el.previousElementSibling;
  const parent = el.parentElement;
  el.outerHTML = html;
  playEnter(prev ? prev.nextElementSibling : parent.firstElementChild, "anim-refresh");
}

export function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function formatTime(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function formatDateHeading(date) {
  const weekday = date.toLocaleDateString(undefined, { weekday: "short" });
  const month = date.toLocaleDateString(undefined, { month: "short" });
  return `${weekday} · ${month} ${date.getDate()}`;
}

// How an event's date reads on a card: "Yesterday", "Today", "Tomorrow", the
// weekday ("Wednesday") for the rest of the coming week, and otherwise the
// actual date ("Sun, Nov 15"). Days in the past beyond yesterday use the date
// too, since a bare weekday would read as upcoming.
export function formatEventDate(ts, now = new Date()) {
  if (!ts) return "";
  const d = new Date(ts);
  const dayNum = (x) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 86400000;
  const diff = dayNum(d) - dayNum(now);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff >= 2 && diff <= 6) return d.toLocaleDateString(undefined, { weekday: "long" });
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

// The moment a post is "about": the time set on it, or (for untimed posts like
// plain announcements) when it was posted. Everything that sorts or groups
// posts by day uses this, not created_at.
export function effectiveTime(update) {
  return update.event_time || update.created_at;
}

// ── Posts with a date but no time ────────────────────────────────────────
// Such a post stores 12:00 UTC on its date; the time is never shown, it sorts ahead of that
// day's timed posts, and it counts as still to come until the day is over.

export function isDateOnly(update) {
  return !!(update.date_only && update.event_time);
}

// A row as it comes from the database, with a no-time post moved to local noon on its date, so
// every page shows that date whatever the reader's time zone. Safe to call twice. (A repeating
// post's dates come from its rule instead, so its row is left alone.)
export function onItsDate(row) {
  if (!row || !isDateOnly(row) || row.recurrence || row.day_localised) return row;
  const t = new Date(row.event_time);
  return { ...row, day_localised: true, event_time: new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), 12).toISOString() };
}

// The post's time as text, or "" when it has none.
export function timeText(update) {
  return update.event_time && !isDateOnly(update) ? formatTime(update.event_time) : "";
}

export function sortTime(update) {
  const t = new Date(effectiveTime(update));
  if (isDateOnly(update)) t.setHours(0, 0, 0, 0);
  return t.getTime();
}

export function hasPassed(update, now = new Date()) {
  const t = new Date(effectiveTime(update));
  if (isDateOnly(update)) t.setHours(23, 59, 59, 999);
  return t < now;
}

// ── Segmented choice (Lunch A / Lunch B, Everyone / ...) ─────────────────
// A row of role="radio" buttons with data-value. Arrow keys move the choice.

export function setSegmented(group, value) {
  const options = [...group.querySelectorAll('[role="radio"]')];
  const checked = options.find((b) => b.dataset.value === value);
  for (const b of options) {
    b.setAttribute("aria-checked", String(b === checked));
    b.tabIndex = b === (checked || options[0]) ? 0 : -1;
  }
}

export function wireSegmented(group, onChange) {
  const choose = (b) => {
    if (!b || b.disabled || b.getAttribute("aria-checked") === "true") return;
    setSegmented(group, b.dataset.value);
    onChange(b.dataset.value);
  };
  group.addEventListener("click", (e) => choose(e.target.closest('[role="radio"]')));
  group.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const options = [...group.querySelectorAll('[role="radio"]:not(:disabled)')];
    const next = options[(options.indexOf(e.target) + step + options.length) % options.length];
    next?.focus();
    choose(next);
  });
}

// Which feed section a post belongs in, judged by its effective time.
export function bucketOf(update, now = new Date()) {
  const t = new Date(effectiveTime(update));
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (t < startToday) return "history";
  if (t < startTomorrow) return "today";
  return "upcoming";
}

export function localDateKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function formatRelative(ts) {
  const diffMs = Date.now() - new Date(ts).getTime();
  const diffSec = Math.round(diffMs / 1000);
  if (diffSec < 60) return "Updated just now";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `Updated ${diffMin} min${diffMin === 1 ? "" : "s"} ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `Updated ${diffHr} hour${diffHr === 1 ? "" : "s"} ago`;
  const diffDay = Math.round(diffHr / 24);
  return `Updated ${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
}

// The red "Cancelled" strip on a card, with the admin's reason when there is one.
export function cancelledBanner(reason = "") {
  const why = reason ? `<span class="cancel-why">${escapeHtml(reason)}</span>` : "";
  return `<div class="cancelled-banner">${icon("i-ban", { size: 14, stroke: 2.9 })}<span>Cancelled</span>${why}</div>`;
}

// ── Room labels ──────────────────────────────────────────────────────────
// North Creek has Buildings 1, 2, 3 and A.
// A room number starting with 1, 2 or 3 is in Building 1, 2 or 3 (2140 is in Building 2).
// A room starting with the letter A followed by a number (A101, A-12) is in Building A.
export function buildingFor(location) {
  const loc = location || "";
  const m = /^\s*([123])\d{2,3}\b/.exec(loc);
  if (m) return Number(m[1]);
  if (/^\s*A[\s-]?\d/i.test(loc)) return "A";
  return null;
}

export function roomLabel(location) {
  const b = buildingFor(location);
  return b ? `${location} · Building ${b}` : location;
}

// ── Post presentation helpers (pinned, event tiles) ──────────────────────

// Any post with a date (prayers, socials, dated announcements) gets a calendar-style tile.
export function isEventPost(update) {
  return !!update.event_time;
}

export function badgesHtml(update) {
  const out = [];
  if (update.pinned) out.push(`<span class="badge badge-pin">${icon("i-pushpin", { size: 13 })}Pinned</span>`);
  return out.join("");
}

export function dateTileHtml(ts, type) {
  const d = new Date(ts);
  const month = d.toLocaleDateString(undefined, { month: "short" });
  return `<div class="date-tile" style="--c:var(--type-${type}-hero)" aria-hidden="true"><span class="dt-mon">${escapeHtml(month)}</span><span class="dt-day">${d.getDate()}</span></div>`;
}

// ── Empty-state icon ─────────────────────────────────────────────────────
// Minimalist: one thin purple line icon, no background shapes.
export function emptyIllustration() {
  return `<svg viewBox="8 8 48 48" width="56" height="56" aria-hidden="true" focusable="false"><path fill="#7a49b8" d="M30.76 15.02A17 17 0 1 0 45.6 38.76A14 14 0 1 1 30.76 15.02Z"/><path fill="#c3a6e8" d="M46 15l1.7 4.1 4.1 1.7-4.1 1.7L46 26.6l-1.7-4.1-4.1-1.7 4.1-1.7z"/></svg>`;
}

export function emptyCardHtml(kind, title, copy, { cta = null, compact = false } = {}) {
  return `<div class="empty-card empty-${kind}${compact ? " compact" : ""}">
    <div class="empty-art">${emptyIllustration(kind)}</div>
    <div class="empty-title">${escapeHtml(title)}</div>
    ${copy ? `<p class="empty-copy">${escapeHtml(copy)}</p>` : ""}
    ${cta ? `<a class="btn btn-secondary empty-cta" href="${escapeHtml(cta.href)}"${cta.panel ? ` data-panel-link="${escapeHtml(cta.panel)}"` : ""}>${escapeHtml(cta.label)}</a>` : ""}
  </div>`;
}

// Run a change that may add or remove content above what the reader is looking at, then scroll by
// the difference so what they are looking at stays exactly where it was. The browser does this
// itself in Chrome, but Safari (including the iOS home-screen app) does not, which is why new
// posts used to wait behind a "scroll up" button. Near the top there is nothing to hold in place.
export function keepPlace(change) {
  if (window.scrollY <= 40) return change();
  const seen = [];
  for (const el of document.querySelectorAll("[data-update-id]")) {
    if (!el.offsetParent) continue; // not on screen (hidden section)
    const r = el.getBoundingClientRect();
    if (r.bottom <= 0) continue;
    if (r.top >= window.innerHeight) break;
    seen.push({ id: el.dataset.updateId, top: r.top });
    if (seen.length >= 6) break;
  }
  change();
  for (const { id, top } of seen) {
    const el = [...document.querySelectorAll("[data-update-id]")].find((n) => n.dataset.updateId === id && n.offsetParent);
    if (!el) continue;
    const delta = el.getBoundingClientRect().top - top;
    if (delta) window.scrollBy(0, delta);
    return;
  }
}
