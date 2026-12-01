// The "Repeat" control on the New post form. It reads the date and time already
// entered above it, so there is nothing to type twice, and turns the choices into
// a recurrence rule (see recurrence.js).
//
// For a weekly post the days are picked from a row of weekday tiles that heads a
// small calendar, so the dates the post will land on are shown as they are picked.

import { addDays, dateKey, occurrenceDates, parseKey, summaryLine, validateRule } from "./recurrence.js?v=5";

const PREVIEW_WEEKS = 5;
const WEEKDAYS = [1, 2, 3, 4, 5];

export function setupRepeat(form) {
  const $ = (id) => form.querySelector(`#${id}`);
  const select = $("repeat-select");
  const panel = $("repeat-panel");
  const daysBox = $("rep-days");
  const preset = $("rep-weekdays");
  const preview = $("rep-preview");
  const endsSelect = $("rep-ends");
  const endDate = $("rep-end-date");
  const endCount = $("rep-end-count");
  const summary = $("repeat-summary");
  const tiles = [...daysBox.querySelectorAll(".week-day")];
  let touchedDays = false;

  // The date and (optional) time chosen above.
  function startParts() {
    const date = form.event_date.value;
    return date ? { date, time: form.event_clock.value } : null;
  }

  function setDays(days) {
    tiles.forEach((t) => t.setAttribute("aria-pressed", String(days.includes(Number(t.dataset.day)))));
  }
  const pressed = () => tiles.filter((t) => t.getAttribute("aria-pressed") === "true").map((t) => Number(t.dataset.day));

  function sync() {
    const on = select.value !== "none";
    panel.hidden = !on;
    daysBox.hidden = select.value !== "weekly";
    endDate.hidden = endsSelect.value !== "on";
    endCount.hidden = endsSelect.value !== "count";
    if (select.value === "weekly" && !touchedDays) {
      const sp = startParts();
      setDays([sp ? parseKey(sp.date).getDay() : new Date().getDay()]);
    }
    update();
  }

  // The rule as chosen so far, whether or not it is complete yet.
  function draft(sp) {
    const rule = {
      v: 1,
      freq: select.value,
      interval: 1,
      start: sp.date,
      time: sp.time,
      ends: { type: "never" },
      changes: [],
    };
    if (rule.freq === "weekly") rule.weekdays = pressed();
    if (endsSelect.value === "on") rule.ends = { type: "on", date: endDate.value };
    if (endsSelect.value === "count") rule.ends = { type: "count", count: Number(endCount.value) };
    return rule;
  }

  // Returns { rule } (null when the post does not repeat) or { error }.
  function build() {
    if (select.value === "none") return { rule: null };
    const sp = startParts();
    if (!sp) return { error: "Set the date above first. A repeating post starts on that date." };
    const rule = draft(sp);
    const error = validateRule(rule);
    return error ? { error } : { rule };
  }

  // Five weeks from the week of the start date (this week until one is chosen), with the
  // dates the rule produces filled in.
  function drawPreview() {
    if (daysBox.hidden) return;
    const sp = startParts();
    const first = sp ? parseKey(sp.date) : new Date();
    const top = addDays(first, -first.getDay());
    const bottom = addDays(top, PREVIEW_WEEKS * 7 - 1);
    let rule = draft(sp || { date: dateKey(first), time: "" });
    // an end that is still being typed shows as "no end" rather than an empty calendar
    if ((rule.ends.type === "on" && !rule.ends.date) || (rule.ends.type === "count" && !(rule.ends.count >= 1))) rule = { ...rule, ends: { type: "never" } };
    const hits = new Set(occurrenceDates(rule, top, bottom).map(dateKey));
    const month = (d, style = "short") => d.toLocaleDateString(undefined, { month: style });
    const title = top.getMonth() === bottom.getMonth() ? `${month(top, "long")} ${top.getFullYear()}` : `${month(top)} – ${month(bottom)} ${bottom.getFullYear()}`;
    const cells = [];
    for (let i = 0; i < PREVIEW_WEEKS * 7; i += 1) {
      const d = addDays(top, i);
      const k = dateKey(d);
      const cls = ["rep-cell", hits.has(k) ? "is-on" : "", sp && d < first ? "is-before" : "", k === dateKey(new Date()) ? "is-today" : ""].filter(Boolean).join(" ");
      cells.push(`<span class="${cls}">${d.getDate() === 1 ? `<small>${month(d)}</small>` : ""}<b>${d.getDate()}</b><i></i></span>`);
    }
    preview.innerHTML = `<div class="rep-preview-title">${title}</div><div class="rep-grid">${cells.join("")}</div>`;
    preview.setAttribute("aria-label", `Calendar preview, ${hits.size} ${hits.size === 1 ? "date" : "dates"} from ${title}`);
  }

  function update() {
    drawPreview();
    preset.setAttribute("aria-pressed", String(pressed().join() === WEEKDAYS.join()));
    if (select.value === "none") {
      summary.textContent = "";
      return;
    }
    const { rule, error } = build();
    summary.textContent = rule ? `${summaryLine(rule)}${rule.time ? "" : " · No set time"}` : error;
    summary.classList.toggle("is-error", !rule);
  }

  function reset() {
    select.value = "none";
    endsSelect.value = "never";
    endDate.value = "";
    endCount.value = "10";
    touchedDays = false;
    setDays([]);
    sync();
  }

  select.addEventListener("change", sync);
  [endsSelect, endDate, endCount, form.event_date, form.event_clock].forEach((el) => {
    el.addEventListener("input", sync);
    el.addEventListener("change", sync);
  });
  daysBox.addEventListener("click", (e) => {
    const tile = e.target.closest(".week-day");
    if (!tile) return;
    touchedDays = true;
    const on = tile.getAttribute("aria-pressed") !== "true";
    // never leave a weekly rule with no days
    if (!on && pressed().length === 1) return;
    tile.setAttribute("aria-pressed", String(on));
    update();
  });
  preset.addEventListener("click", () => {
    touchedDays = true;
    setDays(WEEKDAYS);
    update();
  });

  reset();
  return { build, reset, sync };
}
