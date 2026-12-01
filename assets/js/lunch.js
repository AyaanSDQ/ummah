// Lunch periods: who sees a prayer that is only for Lunch A or Lunch B, and this reader's own
// choice of lunch.
//
// A reader picks one lunch for Monday, Tuesday, Thursday and Friday, and another for Wednesday
// (that day's schedule sometimes differs). Readers have no account, so the choice is kept on the
// device and saved in the database under a random id that only this device knows
// (reader_lunch_preferences, reached only through two database functions).
//
// Nothing here touches the page or the network just by being loaded.

export const LUNCH_LABEL = { a: "Lunch A", b: "Lunch B" };

const STORE = "ummah-lunch"; // { regular, wednesday, dirty }
const ID_STORE = "ummah-reader-id";

const clean = (v) => (v === "a" || v === "b" ? v : null);

// ── Who sees what ────────────────────────────────────────────────────────

// Which of the reader's two choices applies on a date. Null at the weekend: no lunch periods.
export function lunchDayKey(date) {
  const day = date.getDay();
  if (day === 0 || day === 6) return null;
  return day === 3 ? "wednesday" : "regular";
}

// The lunch a post is limited to on its own date, or null when it is for everyone. Only prayers
// can be limited; social events and announcements are always for everyone.
export function postLunch(post) {
  if (post.type !== "prayer" || !clean(post.lunch_audience) || !post.event_time) return null;
  return lunchDayKey(new Date(post.event_time)) ? post.lunch_audience : null;
}

export function visibleFor(post, prefs) {
  const lunch = postLunch(post);
  return !lunch || prefs[lunchDayKey(new Date(post.event_time))] === lunch;
}

// Administrators manage every post, so the admin page (its View and Calendar sections too)
// shows all of them. Everyone else sees what matches their own lunch.
const seesEverything = () => typeof document !== "undefined" && !!document.getElementById("exec-nav");

export function isVisible(post) {
  return seesEverything() || visibleFor(post, getPrefs());
}

// The small "Lunch A" label on a card. A repeating post's own row (the admin list) is labelled
// with its setting; a dated post or occurrence only when the lunch really applies on that date.
export function lunchTagHtml(post) {
  const lunch = post.recurrence && !post.is_occurrence ? (post.type === "prayer" ? clean(post.lunch_audience) : null) : postLunch(post);
  return lunch ? `<span class="lunch-tag">${LUNCH_LABEL[lunch]}</span>` : "";
}

// ── This reader's choice ─────────────────────────────────────────────────

let memory = null; // used when the browser blocks storage

function readStore() {
  try { return JSON.parse(localStorage.getItem(STORE)) || memory; } catch { return memory; }
}

function writeStore(value) {
  memory = value;
  try { localStorage.setItem(STORE, JSON.stringify(value)); } catch {}
}

export function getPrefs() {
  const s = readStore() || {};
  return { regular: clean(s.regular), wednesday: clean(s.wednesday) };
}

export const hasChosenLunches = () => { const p = getPrefs(); return !!(p.regular && p.wednesday); };

function storedReaderId() {
  try { return localStorage.getItem(ID_STORE) || memory?.id || null; } catch { return memory?.id || null; }
}

function readerId() {
  let id = storedReaderId();
  if (id) return id;
  id = crypto.randomUUID?.() || "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
  try { localStorage.setItem(ID_STORE, id); } catch { memory = { ...memory, id }; }
  return id;
}

const announce = () => document.dispatchEvent(new CustomEvent("lunchchange", { detail: getPrefs() }));

// "regular" or "wednesday". Takes effect on screen at once; resolves true once it is also saved
// in the database, false if that has to wait (offline, for example).
export function setPref(key, value) {
  writeStore({ ...readStore(), ...getPrefs(), [key]: clean(value), dirty: true });
  announce();
  return savePrefs();
}

const database = async () => (await import("./supabase-client.js")).supabase;

// Saves run one after another, so a slow earlier save can never overwrite a newer choice.
let queue = Promise.resolve(true);
export function savePrefs() {
  queue = queue.then(async () => {
    if (!readStore()?.dirty) return true;
    const sent = getPrefs();
    try {
      const { error } = await (await database()).rpc("save_lunch_preferences", { p_reader: readerId(), p_regular: sent.regular, p_wednesday: sent.wednesday });
      if (error) throw error;
    } catch (err) {
      console.warn("Lunch choice not saved to the database yet", err?.message || err);
      return false;
    }
    const now = getPrefs();
    if (now.regular === sent.regular && now.wednesday === sent.wednesday) writeStore({ ...readStore(), dirty: false });
    return true;
  });
  return queue;
}

// Called when the app opens: send anything still unsaved, otherwise take what the database holds.
export async function syncPrefs() {
  if (readStore()?.dirty) return savePrefs();
  if (!storedReaderId()) return true; // never chosen anything: nothing to fetch, no id created
  try {
    const { data, error } = await (await database()).rpc("get_lunch_preferences", { p_reader: storedReaderId() });
    if (error) throw error;
    if (readStore()?.dirty) return savePrefs(); // chosen while we were asking
    const row = Array.isArray(data) ? data[0] : null;
    const mine = getPrefs();
    if (!row) {
      if (!mine.regular && !mine.wednesday) return true;
      writeStore({ ...mine, dirty: true });
      return savePrefs();
    }
    const theirs = { regular: clean(row.regular_lunch), wednesday: clean(row.wednesday_lunch) };
    if (theirs.regular !== mine.regular || theirs.wednesday !== mine.wednesday) {
      writeStore({ ...theirs, dirty: false });
      announce();
    }
    return true;
  } catch (err) {
    console.warn("Couldn't check the saved lunch choice", err?.message || err);
    return false;
  }
}

if (typeof window !== "undefined") {
  // Changed in another open tab: this one follows.
  window.addEventListener("storage", (e) => { if (e.key === STORE) announce(); });
  window.addEventListener("online", () => savePrefs());
}
