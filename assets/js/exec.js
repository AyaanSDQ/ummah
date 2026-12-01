import { supabase } from "./supabase-client.js";
import { icon } from "./icons.js?v=16";
import {
  describeRule, describeEnds, expandSeries, nextActive, effectiveFields, endBefore, withChange, firstOccurrence,
  isFirstOccurrence, overrideCount, parseKey, addDays, startOfDay, storedTime,
} from "./recurrence.js?v=5";
import { setupRepeat } from "./exec-repeat.js?v=5";
import { enhancePickers } from "./datetime-picker.js?v=9";
import { setupRooms, setRoom } from "./exec-room.js?v=2";
import { TYPE_META, escapeHtml, formatTime, formatDateHeading, formatEventDate, localDateKey, roomLabel, cancelledBanner, animateRemove, keepPlace, playEnter, revealNew, swapCard, timeText, hasPassed, setSegmented, wireSegmented, onItsDate } from "./shared.js?v=38";
import { LUNCH_LABEL, lunchDayKey, lunchTagHtml } from "./lunch.js?v=1";

const loginView = document.getElementById("login-view");
const appView = document.getElementById("app-view");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const loginSubmit = document.getElementById("login-submit");
const headerLogout = document.getElementById("header-logout");

const newPostToggle = document.getElementById("new-post-toggle");
const newPostChev = document.getElementById("new-post-chev");
const postForm = document.getElementById("post-form");
const typeGrid = document.getElementById("type-grid");
const locationLabel = document.getElementById("location-label");
const formError = document.getElementById("form-error");
const discardBtn = document.getElementById("discard-btn");
const execNav = document.getElementById("exec-nav");
const submitBtn = postForm.querySelector('button[type="submit"]');
const dateHint = document.getElementById("date-hint");
const audienceField = document.getElementById("audience-field");
const audienceChoice = document.getElementById("audience-choice");
const audienceHelp = document.getElementById("audience-help");

const listView = document.getElementById("list-view");
const listEl = document.getElementById("events-list");
const listSkeleton = document.getElementById("list-skeleton");

const detailView = document.getElementById("detail-view");
const detailBack = document.getElementById("detail-back");
const detailSkeleton = document.getElementById("detail-skeleton");
const detailContent = document.getElementById("detail-content");
const detailCardEl = document.getElementById("detail-card");
const notesForm = document.getElementById("notes-form");
const notesInput = document.getElementById("notes-input");
const notesStatus = document.getElementById("notes-status");
const cancelForm = document.getElementById("cancel-form");
const cancelReasonInput = document.getElementById("cancel-reason");
const cancelCount = document.getElementById("cancel-count");
const cancelError = document.getElementById("cancel-error");
const cancelBack = document.getElementById("cancel-back");
const eventsCount = document.getElementById("events-count");
const detailActionbar = document.getElementById("detail-actionbar");
const occStrip = document.getElementById("occ-strip");
const editForm = document.getElementById("edit-form");
const editScope = document.getElementById("edit-scope");
const editError = document.getElementById("edit-error");
const deleteForm = document.getElementById("delete-form");
const deleteScope = document.getElementById("delete-scope");
const cancelScope = document.getElementById("cancel-scope");
const detailHint = document.getElementById("detail-hint");

let selectedType = "prayer";
let selectedAudience = "everyone"; // prayers only: "everyone" | "a" | "b"
let currentUserId = null;
let currentDetailUpdate = null;
let execChannel = null;
let detailOccDate = null; // for a repeating post: the date being looked at ("YYYY-MM-DD")
let repeatCtl = null;
let appShownFor = null; // the signed-in user the admin screens are currently showing
let readerLoaded = false; // the View section reuses the Updates page code, loaded once after sign-in
let detailId = null; // the post open on its own view
let listScroll = 0; // where the list was scrolled to when a post was opened
let lastRefreshAt = Date.now();


init();

async function init() {
  wireLoginForm();
  wireNewPostForm();
  wireDetailView();

  listEl.addEventListener("click", (e) => {
    const card = e.target.closest("[data-update-id]");
    if (!card) return;
    openDetail(card.dataset.updateId);
  });

  window.addEventListener("popstate", syncFromHistory);
  wireStayCurrent();

  supabase.auth.onAuthStateChange((_event, session) => {
    renderForSession(session);
  });

  const { data } = await supabase.auth.getSession();
  renderForSession(data.session);
}

async function renderForSession(session) {
  if (!session) {
    appShownFor = null;
    currentUserId = null;
    loginView.hidden = false;
    appView.hidden = true;
    execNav.hidden = true;
    headerLogout.hidden = true;
    teardownRealtime();
    return;
  }
  // Supabase reports "signed in" again whenever the app comes back to the front or the token is
  // renewed. That must not throw away what the admin has open (a post, a half-written form).
  if (appShownFor === session.user.id) return;
  appShownFor = session.user.id;

  currentUserId = session.user.id;
  loginView.hidden = true;
  appView.hidden = false;
  headerLogout.hidden = false;
  showListView();
  await loadEventsAndHeader();
  setupRealtime();

  // The address can ask for one post (exec.html#post-<id>: a reload, or a tapped notification).
  // The list sits underneath it in the history, so Back goes to the list.
  if (location.hash.startsWith("#post-")) {
    const id = location.hash.slice(6);
    history.replaceState({ panel: "admin" }, "", location.pathname + location.search);
    openDetail(id);
  }

  // The View section is the public Updates page; it starts loading now so it is ready when opened.
  if (!readerLoaded) {
    readerLoaded = true;
    import("./reader.js?v=55").catch((err) => console.error("Failed to load the preview", err));
  }
}

// ── History: the browser's Back button steps out of whatever is open ─────
// States: the list (nothing extra), the New post form, a post's own view, and a panel on a post
// (Cancel / Edit / Delete). Each is one history entry on top of the one before it.

function pushLayer(layer, extra = {}) {
  const st = history.state || {};
  history.pushState({ panel: "admin", layer, depth: (st.depth || 0) + 1, ...extra }, "", extra.url || location.href);
}

function syncFromHistory() {
  if (!currentUserId) return;
  const st = history.state || {};
  if ((st.panel || "admin") !== "admin") return; // another section is showing

  const wantForm = st.layer === "form";
  if (postForm.classList.contains("open") !== wantForm) setFormOpen(wantForm);

  if (st.layer === "detail") {
    if (detailView.hidden || detailId !== st.id) openDetail(st.id, { fromHistory: true });
    else if (!st.sub) hidePanels();
  } else if (!detailView.hidden) {
    showList();
  }
}

// Back to the list (the history was already moved, or is being moved by the caller).
function showList({ reload = true } = {}) {
  detailId = null;
  currentDetailUpdate = null;
  hidePanels();
  showListView();
  window.scrollTo(0, listScroll);
  if (reload) loadEventsAndHeader({ quiet: true });
}

// The "All events" button: the same as the Back button.
function leaveDetail() {
  const st = history.state || {};
  if (st.layer === "detail") history.go(st.sub ? -2 : -1); // the popstate handler shows the list
  else showList();
}

// ── Realtime ─────────────────────────────────────────────────────────────
// Execs can SELECT every row (no RLS visibility-transition problem like the
// reader page has), so this just patches or prepends cards directly — no
// deferral, no animation, matching the exec list's existing "show every
// status inline" design.

function setupRealtime() {
  if (execChannel) return;
  execChannel = supabase
    .channel("exec-updates")
    .on("postgres_changes", { event: "*", schema: "public", table: "updates" }, (payload) => {
      if (payload.new && payload.new.type !== "exec_meeting") applyExecRealtimeRow(onItsDate(payload.new));
    })
    .subscribe((status) => {
      // After the live connection drops and returns, anything posted in the gap was missed: catch up.
      if (status === "SUBSCRIBED") {
        if (hadConnection) { lastRefreshAt = 0; refreshNow(); }
        hadConnection = true;
      }
    });
}
let hadConnection = false;

function teardownRealtime() {
  if (!execChannel) return;
  supabase.removeChannel(execChannel);
  execChannel = null;
}

// An existing post is patched where it already sits, so cancelling, pinning or
// editing never moves it. Only a brand-new post is added (at the top).
function applyExecRealtimeRow(row) {
  if (row.status === "deleted") return removeFromList(row.id);
  const html = execCardHtml(row);
  const existingEl = listEl.querySelector(`[data-update-id="${row.id}"]`);

  if (existingEl) {
    swapCard(existingEl, html); // patched where it sits, with a quick fade so the change is noticed
    syncEventsCount();
    return;
  }

  const emptyState = listEl.querySelector(".empty-state");
  if (emptyState) listEl.innerHTML = "";
  const add = () => revealNew(() => listEl.insertAdjacentHTML("afterbegin", html)); // the new post fades in at the top
  if (listView.hidden || document.body.dataset.panel !== "admin") add();
  else keepPlace(add); // a new post appears at the top without moving what the admin is looking at
  syncEventsCount();
}

// A deleted post leaves the list (sliding out), here and on every other open
// admin screen, and never comes back on reload: the list query skips deleted rows.
function removeFromList(id) {
  const el = listEl.querySelector(`[data-update-id="${id}"]`);
  if (!el) return syncEventsCount();
  animateRemove(el, () => {
    syncEventsCount();
    if (!listEl.querySelector("[data-update-id]")) {
      listEl.innerHTML = `<div class="empty-state">${icon("i-inbox", { size: 22 })}<div class="title">No events posted yet.</div></div>`;
    }
  });
}

function syncEventsCount() {
  const rows = listEl.querySelectorAll("[data-update-id]:not(.deleted)");
  eventsCount.textContent = String(rows.length);
}

// ── View toggle (list ↔ detail) ─────────────────────────────────────────

function showListView() {
  const was = listView.hidden;
  listView.hidden = false;
  detailView.hidden = true;
  execNav.hidden = false;
  if (was) playEnter(listView); // coming back from a post: the list fades up
}

function showDetailView() {
  const was = detailView.hidden;
  listView.hidden = true;
  detailView.hidden = false;
  execNav.hidden = true;
  if (was) playEnter(detailView); // opening a post: it fades up
}

// ── Login ────────────────────────────────────────────────────────────────

// Executives log in with a username only; no email address is ever collected,
// stored or used. Supabase Auth itself needs an email-shaped identifier, so the
// username is turned into a placeholder on a reserved domain that can never
// receive mail. Anything that isn't a valid username (a real email address
// included) is rejected here and never reaches Supabase.
const AUTH_PLACEHOLDER_DOMAIN = "ummah.example.com";
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{1,30}$/; // same rule as executives.username in the database

function usernameToAuthId(input) {
  const username = input.trim().toLowerCase();
  return USERNAME_PATTERN.test(username) ? `${username}@${AUTH_PLACEHOLDER_DOMAIN}` : null;
}

function wireLoginForm() {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.hidden = true;
    loginSubmit.disabled = true;
    loginSubmit.textContent = "Logging in…";

    const authId = usernameToAuthId(loginForm.username.value);
    const password = loginForm.password.value;
    const { error } = authId
      ? await supabase.auth.signInWithPassword({ email: authId, password })
      : { error: new Error("Invalid username") };

    loginSubmit.disabled = false;
    loginSubmit.textContent = "Log in";
    if (error) {
      loginError.textContent = "Login failed — check your username and password.";
      loginError.hidden = false;
      return;
    }
    loginForm.reset();
  });

  const logout = async () => {
    await supabase.auth.signOut();
    location.replace("index.html"); // replace, so Back never returns to an admin page after signing out
  };
  headerLogout.addEventListener("click", logout);
}

// ── Header + list ────────────────────────────────────────────────────────

async function loadEventsAndHeader({ quiet = false } = {}) {
  if (!quiet) {
    listSkeleton.hidden = false;
    listEl.innerHTML = "";
  }
  lastRefreshAt = Date.now();

  // Exec meetings are no longer a post type, so any old ones stay out of the list.
  const { data: updates, error: updatesError } = await supabase
    .from("updates")
    .select("*")
    .neq("type", "exec_meeting")
    .neq("status", "deleted")
    .order("created_at", { ascending: false })
    .limit(100);

  listSkeleton.hidden = true;

  if (updatesError) {
    if (quiet) return; // keep what is on screen
    listEl.innerHTML = `<div class="empty-state">${icon("i-inbox", { size: 22 })}<div class="title">Couldn't load events.</div></div>`;
    return;
  }

  // Execs see posts in the order they were created (their edit history), not
  // by the event time that readers see.
  listEl.innerHTML = (updates || []).length
    ? (updates || []).map((u) => execCardHtml(onItsDate(u))).join("")
    : `<div class="empty-state">${icon("i-inbox", { size: 22 })}<div class="title">No events posted yet.</div></div>`;
  if (!quiet) playEnter(listEl); // the list replaces the loading placeholder
  syncEventsCount();
}

// Same card design as the Updates page, so the two screens read as one app.
function execCardHtml(update) {
  const meta = TYPE_META[update.type];
  if (!meta) return "";

  if (update.status === "deleted") return "";

  if (update.recurrence) return seriesCardHtml(update, meta);

  const pinned = update.pinned ? `<span class="pin-badge" title="Pinned" aria-label="Pinned">${icon("i-pushpin", { size: 14 })}</span>` : "";
  const body = `
    ${pinned}
    <div class="list-icon" style="color:var(--type-${update.type}-icon)">${icon(meta.iconId, { size: 22 })}</div>
    <div class="list-body">
      <div class="list-kicker" style="--c:var(--type-${update.type}-hero)"><span class="type-pill"><i></i>${meta.label}</span>${lunchTagHtml(update)}</div>
      <div class="list-title">${escapeHtml(update.title)}</div>
      <div class="list-meta">${execMetaLine(update)}</div>
    </div>
    <span class="go-btn" aria-hidden="true">${icon("i-chev", { size: 15 })}</span>`;

  if (update.status === "cancelled") {
    return `<div class="hist-card exec-item" data-update-id="${update.id}" style="--c:var(--type-${update.type}-hero)">
      ${cancelledBanner(update.cancel_reason)}
      <div class="list-card" style="box-shadow:none;margin-bottom:0">${body}</div>
    </div>`;
  }
  return `<div class="list-card exec-item" style="--c:var(--type-${update.type}-hero)" data-update-id="${update.id}">${body}</div>`;
}

// A repeating post is one row in the list: its rule and the next date, not one row per date.
function seriesCardHtml(update, meta) {
  const pinned = update.pinned ? `<span class="pin-badge" title="Pinned" aria-label="Pinned">${icon("i-pushpin", { size: 14 })}</span>` : "";
  // The rule itself ("Weekly · Wed") lives in the edit view; the card only says when it happens next.
  const next = nextUpcoming(update);
  const when = next ? seriesWhen(next) : "Ended";
  const changes = overrideCount(update);
  const meta2 = [when, changes ? `${changes} ${changes === 1 ? "change" : "changes"}` : ""].filter(Boolean).join(" · ");
  return `<div class="list-card exec-item is-series" style="--c:var(--type-${update.type}-hero)" data-update-id="${update.id}">
    ${pinned}
    <div class="list-icon" style="color:var(--type-${update.type}-icon)">${icon(meta.iconId, { size: 22 })}</div>
    <div class="list-body">
      <div class="list-kicker" style="--c:var(--type-${update.type}-hero)"><span class="type-pill"><i></i>${meta.label}</span>${lunchTagHtml(update)}</div>
      <div class="list-title">${escapeHtml(update.title)}</div>
      <div class="list-meta"><span>${escapeHtml(meta2)}</span><span class="rec-mark">${icon("i-repeat", { size: 13 })}Repeats</span></div>
    </div>
    <span class="go-btn" aria-hidden="true">${icon("i-chev", { size: 15 })}</span>
  </div>`;
}

// First active occurrence that has not started yet (an earlier one today is already stale;
// one with no set time stays current until the day is over).
function nextUpcoming(row) {
  const now = new Date();
  return nextActive(row, startOfDay(now), { where: (o) => !hasPassed(o, now) });
}

// "Today · 1:00 PM", "Wed · 1:00 PM", or "Wed, Nov 25 · 1:00 PM" when it is more than a week out
// (just the day when there is no set time).
function seriesWhen(occurrence) {
  const d = new Date(occurrence.event_time);
  const days = Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000);
  const day = days === 0
    ? "Today"
    : d.toLocaleDateString(undefined, days < 7 ? { weekday: "short" } : { weekday: "short", month: "short", day: "numeric" });
  return [day, timeText(occurrence)].filter(Boolean).join(" · ");
}

function execMetaLine(update) {
  const isToday = !!update.event_time && localDateKey(update.event_time) === localDateKey(new Date());
  return update.event_time
    ? [isToday ? "Today" : formatDateHeading(new Date(update.event_time)), timeText(update)].filter(Boolean).join(" ")
    : formatDateHeading(new Date(update.created_at));
}

// ── New post form ────────────────────────────────────────────────────────

// Prayer and Social posts need a date; announcements don't. A time is always optional, but a
// time without a date means nothing. Until then the submit button is faded out and reads
// "Set date".
function needsDate() {
  return selectedType !== "announcement" || !!postForm.event_clock.value;
}

function syncSubmitState() {
  const blocked = needsDate() && !postForm.event_date.value;
  submitBtn.disabled = blocked;
  submitBtn.textContent = blocked ? "Set date" : "Post update";
  dateHint.textContent = needsDate() ? "(required)" : "(optional)";
  syncAudience();
}

// Prayers can be limited to one lunch. Lunch periods only exist Monday to Friday, so for a
// single weekend date the choice stays on Everyone.
function syncAudience() {
  const prayer = selectedType === "prayer";
  audienceField.hidden = !prayer;
  if (!prayer) return;
  const date = postForm.event_date.value;
  const repeating = postForm.repeat.value !== "none";
  const weekend = !!date && !repeating && !lunchDayKey(parseKey(date));
  audienceChoice.querySelectorAll('[data-value="a"], [data-value="b"]').forEach((b) => { b.disabled = weekend; });
  if (weekend) selectedAudience = "everyone";
  setSegmented(audienceChoice, selectedAudience);

  if (weekend) audienceHelp.textContent = "Lunch periods are Monday to Friday, so a weekend prayer is for everyone.";
  else if (selectedAudience === "everyone") audienceHelp.textContent = "Everyone sees this prayer.";
  else {
    const label = LUNCH_LABEL[selectedAudience];
    const dayKind = date && !repeating ? lunchDayKey(parseKey(date)) : null;
    audienceHelp.textContent = dayKind === "wednesday"
      ? `Only people in ${label} on Wednesdays will see it.`
      : dayKind
        ? `Only people in ${label} on Monday, Tuesday, Thursday and Friday will see it.`
        : `Each date shows only to people in ${label} that day. Weekend dates show to everyone.`;
  }
}

function resetAudience() {
  selectedAudience = "everyone";
  syncAudience();
}

function wireNewPostForm() {
  enhancePickers(document); // computers get the app's own date and time picker
  setupRooms(document); // the Room control: usual rooms plus an Other box
  repeatCtl = setupRepeat(postForm);
  for (const field of [postForm.event_date, postForm.event_clock]) {
    field.addEventListener("input", syncSubmitState);
    field.addEventListener("change", syncSubmitState);
  }
  postForm.repeat.addEventListener("change", syncAudience);
  wireSegmented(audienceChoice, (value) => { selectedAudience = value; syncAudience(); });
  postForm.addEventListener("reset", () => setTimeout(() => { resetAudience(); syncSubmitState(); }, 0));
  syncSubmitState();

  newPostToggle.addEventListener("click", () => {
    if (postForm.classList.contains("open")) return dismissForm();
    pushLayer("form"); // Back closes the form
    setFormOpen(true);
  });

  discardBtn.addEventListener("click", () => {
    dismissForm();
    formError.hidden = true;
  });

  typeGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".type-option");
    if (!btn) return;
    selectedType = btn.dataset.type;
    typeGrid.querySelectorAll(".type-option").forEach((b) => b.classList.toggle("selected", b === btn));
    locationLabel.textContent = "Room";
    syncSubmitState();
  });

  postForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    formError.hidden = true;
    submitBtn.disabled = true;

    const title = postForm.title.value.trim();
    const location = postForm.location.value.trim();
    const date = postForm.event_date.value;
    const time = postForm.event_clock.value;
    const body = postForm.notes.value.trim();

    if (!title) {
      formError.textContent = "Title is required.";
      formError.hidden = false;
      syncSubmitState();
      return;
    }
    if (needsDate() && !date) {
      formError.textContent = time ? "Pick a date for that time." : "Set a date for this post.";
      formError.hidden = false;
      syncSubmitState();
      return;
    }

    const repeat = repeatCtl.build();
    if (repeat.error) {
      formError.textContent = repeat.error;
      formError.hidden = false;
      syncSubmitState();
      return;
    }

    const payload = {
      type: selectedType,
      title,
      location: location || null,
      event_time: date ? storedTime(parseKey(date), time) : null,
      body: body || null,
      posted_by: currentUserId,
    };
    if (repeat.rule) {
      // The post's own time is the first date the rule actually produces.
      payload.event_time = storedTime(firstOccurrence(repeat.rule), repeat.rule.time);
      payload.recurrence = repeat.rule;
    }
    // Only sent when used, so ordinary posts don't depend on the newest database columns.
    if (date && !time) payload.date_only = true;
    if (selectedType === "prayer" && selectedAudience !== "everyone") payload.lunch_audience = selectedAudience;
    // Optional presentation fields are only sent when used.
    const pinned = postForm.pinned.checked;
    if (pinned) payload.pinned = true;

    const { error } = await supabase.from("updates").insert(payload);

    syncSubmitState();

    if (error) {
      console.error("Post failed", error);
      formError.textContent = payload.date_only || payload.lunch_audience
        ? "Couldn't post. Lunch choices and posts without a time need the latest database migration (lunch periods)."
        : repeat.rule
        ? "Couldn't post the repeating post. Make sure the latest database migration (recurring posts) has been applied."
        : pinned
        ? "Couldn't post. If you used a pin, make sure the latest database migration has been applied."
        : "Couldn't post — check the required fields and try again.";
      formError.hidden = false;
      return;
    }

    announceChange();
    postForm.reset();
    repeatCtl.reset();
    selectedType = "prayer";
    selectedAudience = "everyone";
    typeGrid.querySelectorAll(".type-option").forEach((b) => b.classList.toggle("selected", b.dataset.type === "prayer"));
    locationLabel.textContent = "Room";
    syncSubmitState();
    dismissForm();
    loadEventsAndHeader({ quiet: true });
  });
}

function setFormOpen(open) {
  postForm.classList.toggle("open", open);
  newPostChev.classList.toggle("collapsed", !open);
}

// Close the form the way Back would, so the history stays in step.
function dismissForm() {
  if (history.state?.layer === "form") history.back(); // the popstate handler closes it
  else setFormOpen(false);
}

// ── Detail view ──────────────────────────────────────────────────────────

function wireDetailView() {
  detailBack.addEventListener("click", leaveDetail);

  detailActionbar.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn || !currentDetailUpdate) return;
    const action = btn.dataset.action;

    // Cancelling asks for a short reason first (shown to readers).
    if (action === "cancel") return openCancelForm();
    if (isSeries(currentDetailUpdate)) {
      if (action === "edit") return openEditForm();
      if (action === "restore-occ") return restoreOccurrence();
      if (action === "delete") {
        deleteScope.innerHTML = scopeGroupHtml("delete-scope", scopeOptions("delete", currentDetailUpdate, detailOccDate));
        return openPanel(deleteForm);
      }
    }

    // Pin / Unpin only flips the pinned flag; the rest change status.
    let changes;
    if (action === "pin" || action === "unpin") changes = { pinned: action === "pin" };
    else if (action === "delete") changes = { status: "deleted" };
    else changes = currentDetailUpdate.cancel_reason ? { status: "active", cancel_reason: null } : { status: "active" };
    await applyChanges(changes, action);
  });

  cancelReasonInput.addEventListener("input", () => {
    cancelCount.textContent = String(cancelReasonInput.value.length);
    cancelError.hidden = true;
  });

  cancelBack.addEventListener("click", closeCancelForm);

  occStrip.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-occ]");
    if (!chip || !currentDetailUpdate) return;
    detailOccDate = chip.dataset.occ;
    renderSeriesDetail();
  });
  editForm.addEventListener("submit", (e) => { e.preventDefault(); submitEdit(); });
  document.getElementById("edit-back").addEventListener("click", closeCancelForm);
  deleteForm.addEventListener("submit", (e) => { e.preventDefault(); submitSeriesDelete(); });
  document.getElementById("delete-back").addEventListener("click", closeCancelForm);

  cancelForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const reason = cancelReasonInput.value.trim().slice(0, 99);
    if (!reason) {
      cancelError.textContent = "Add a short reason for the cancellation.";
      cancelError.hidden = false;
      return;
    }
    if (isSeries(currentDetailUpdate)) return submitSeriesCancel(reason);
    await applyChanges({ status: "cancelled", cancel_reason: reason }, "cancel");
  });

  // Notes belong to the one post that is open; the save targets that post's id.
  notesForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentDetailUpdate) return;
    const updateId = currentDetailUpdate.id;
    const saveBtn = notesForm.querySelector('button[type="submit"]');
    saveBtn.disabled = true;
    notesStatus.textContent = "Saving…";
    const body = notesInput.value.trim();
    const { error } = await supabase.from("updates").update({ body: body || null }).eq("id", updateId);
    saveBtn.disabled = false;
    if (error) {
      console.error("Failed to save notes", error);
      notesStatus.textContent = "Couldn't save. Try again.";
      return;
    }
    if (currentDetailUpdate && currentDetailUpdate.id === updateId) {
      currentDetailUpdate.body = body || null;
      renderDetailCard(currentDetailUpdate);
      announceChange(currentDetailUpdate);
    } else announceChange();
    notesStatus.textContent = "Saved.";
  });
  notesInput.addEventListener("input", () => { notesStatus.textContent = ""; });
}

// The Calendar section shows a change at once, without waiting to hear it back from the database.
function announceChange(row) {
  document.dispatchEvent(new CustomEvent("postschanged", { detail: { row } }));
}

async function applyChanges(changes, action) {
  const target = currentDetailUpdate;
  detailActionbar.querySelectorAll("button").forEach((b) => (b.disabled = true));
  cancelForm.querySelectorAll("button").forEach((b) => (b.disabled = true));

  const { error } = await supabase.from("updates").update(changes).eq("id", target.id);

  cancelForm.querySelectorAll("button").forEach((b) => (b.disabled = false));
  if (error) {
    console.error(`Failed to ${action} post`, error);
    detailActionbar.querySelectorAll("button").forEach((b) => (b.disabled = false));
    if (!cancelForm.hidden) {
      cancelError.textContent = "Couldn't cancel. Check your connection and try again.";
      cancelError.hidden = false;
    } else {
      detailHint.textContent = "Couldn't save that change. Try again.";
    }
    return;
  }

  announceChange({ ...target, ...changes });

  if (action === "delete") {
    const st = history.state || {};
    showList({ reload: false });
    if (st.layer === "detail") history.go(st.sub ? -2 : -1);
    removeFromList(target.id);
    return;
  }

  Object.assign(target, changes);
  if (isSeries(target)) return renderSeriesDetail();
  closeCancelForm();
  renderDetailCard(target);
  renderNotes(target);
  renderActionBar(target);
}

const panels = [cancelForm, editForm, deleteForm];

function openPanel(panel) {
  panels.forEach((p) => { p.hidden = p !== panel; });
  detailActionbar.hidden = true;
  detailHint.hidden = true;
  if (!history.state?.sub) pushLayer("detail", { sub: true, id: detailId }); // Back closes the panel
}

function openCancelForm() {
  cancelReasonInput.value = "";
  cancelCount.textContent = "0";
  cancelError.hidden = true;
  const series = isSeries(currentDetailUpdate);
  cancelScope.hidden = !series;
  if (series) {
    cancelScope.innerHTML = scopeGroupHtml("cancel-scope", scopeOptions("cancel", currentDetailUpdate, detailOccDate));
    cancelForm.querySelector('button[type="submit"]').textContent = "Cancel";
  } else {
    cancelForm.querySelector('button[type="submit"]').textContent = "Cancel this post";
  }
  openPanel(cancelForm);
  cancelReasonInput.focus();
}

function hidePanels() {
  panels.forEach((p) => { p.hidden = true; });
  detailActionbar.hidden = false;
  detailHint.hidden = false;
}

function closeCancelForm() {
  hidePanels();
  if (history.state?.sub) history.back(); // step the history out of the panel too
}

// ── Repeating posts: dates, scope and saving ────────────────────────────

const isSeries = (u) => !!u?.recurrence;

function shortDateLabel(dateStr) {
  return parseKey(dateStr).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

// The occurrence being looked at, or null if that date is not (or no longer) one.
function occurrenceOf(row, dateStr) {
  if (!dateStr) return null;
  const d = parseKey(dateStr);
  return expandSeries(row, d, d)[0] || null;
}

function defaultOccurrenceDate(row) {
  const next = nextActive(row, startOfDay(new Date()));
  if (next) return next.occurrence_date;
  const past = expandSeries(row, parseKey(row.recurrence.start), startOfDay(new Date()));
  return past.length ? past[past.length - 1].occurrence_date : null;
}

// What the admin can apply an action to. "This and all future" is not offered on the first
// date (that is the same as the whole series), and cancelling never offers the whole series.
function scopeOptions(kind, row, date) {
  const first = isFirstOccurrence(row.recurrence, date);
  const label = shortDateLabel(date);
  const opts = [{ value: "occurrence", label: "This occurrence", hint: label }];
  if (!first) opts.push({ value: "future", label: "This and all future", hint: kind === "cancel" ? `Cancels ${label} and ends the series there` : `From ${label} on` });
  if (kind !== "cancel") opts.push({ value: "all", label: "All occurrences", hint: "The whole series, including past dates" });
  return opts;
}

function scopeGroupHtml(name, options) {
  return `<legend class="scope-legend">Apply to</legend>` + options.map((o, i) =>
    `<label class="scope-opt"><input type="radio" name="${name}" value="${o.value}"${i === 0 ? " checked" : ""}><span><b>${escapeHtml(o.label)}</b><small>${escapeHtml(o.hint || "")}</small></span></label>`).join("");
}

const readScope = (container) => container.querySelector("input:checked")?.value || "occurrence";

// A short strip of dates: the last two and the next several. Tap one to look at it.
function renderOccStrip(row) {
  const today = startOfDay(new Date());
  const list = [
    ...expandSeries(row, addDays(today, -60), addDays(today, -1)).slice(-2),
    ...expandSeries(row, today, addDays(today, 180)).slice(0, 8),
  ];
  if (detailOccDate && !list.some((o) => o.occurrence_date === detailOccDate)) {
    const picked = occurrenceOf(row, detailOccDate);
    if (picked) list.push(picked);
    list.sort((a, b) => (a.occurrence_date < b.occurrence_date ? -1 : 1));
  }
  occStrip.hidden = false;
  occStrip.innerHTML = `<div class="occ-label">Dates</div><div class="occ-chips">${
    list.length
      ? list.map((o) => `<button type="button" class="occ-chip${o.occurrence_date === detailOccDate ? " selected" : ""}${o.status === "cancelled" ? " is-cancelled" : ""}${hasPassed(o) ? " is-past" : ""}" data-occ="${o.occurrence_date}">${escapeHtml(shortDateLabel(o.occurrence_date))}</button>`).join("")
      : `<span class="form-hint">No dates left in this series.</span>`
  }</div>`;
}

function renderSeriesDetail() {
  const row = currentDetailUpdate;
  if (!occurrenceOf(row, detailOccDate)) detailOccDate = defaultOccurrenceDate(row);
  closeCancelForm();
  renderDetailCard(row);
  renderOccStrip(row);
  renderNotes(row);
  renderActionBar(row);
}

async function saveSeries(patch, failMessage) {
  const target = currentDetailUpdate;
  detailActionbar.querySelectorAll("button").forEach((b) => (b.disabled = true));
  const { error } = await supabase.from("updates").update(patch).eq("id", target.id);
  detailActionbar.querySelectorAll("button").forEach((b) => (b.disabled = false));
  if (error) {
    console.error("Failed to save repeating post", error);
    detailHint.textContent = failMessage || "Couldn't save that change. Try again.";
    return false;
  }
  Object.assign(target, patch);
  announceChange(target);
  return true;
}

// Remove some fields from every override on/after a date and every "from" change after it
// (used when a wider edit makes them pointless).
function stripFields(row, keys, fromDate) {
  const overrides = {};
  for (const [d, ov] of Object.entries(row.occurrence_overrides || {})) {
    const copy = { ...ov };
    if (!fromDate || d >= fromDate) keys.forEach((k) => delete copy[k]);
    if (Object.keys(copy).length) overrides[d] = copy;
  }
  const changes = [];
  for (const c of row.recurrence.changes || []) {
    const copy = { ...c };
    if (!fromDate || c.from > fromDate) keys.forEach((k) => delete copy[k]);
    if (Object.keys(copy).length > 1) changes.push(copy);
  }
  return { overrides, changes };
}

function openEditForm() {
  const row = currentDetailUpdate;
  const f = effectiveFields(row, detailOccDate);
  editForm.title.value = f.title || "";
  setRoom(editForm, f.location);
  editForm.time.value = f.time || "";
  editForm.body.value = f.body || "";
  editError.hidden = true;
  editScope.innerHTML = scopeGroupHtml("edit-scope", scopeOptions("edit", row, detailOccDate));
  openPanel(editForm);
  editForm.title.focus();
}

async function submitEdit() {
  const row = currentDetailUpdate;
  const date = detailOccDate;
  const f = effectiveFields(row, date);
  const next = {
    title: editForm.title.value.trim(),
    location: editForm.location.value.trim() || null,
    time: editForm.time.value,
    body: editForm.body.value.trim() || null,
  };
  if (!next.title) { editError.textContent = "Title is required."; editError.hidden = false; return; }

  const changed = {};
  for (const k of ["title", "location", "time", "body"]) if ((next[k] || null) !== (f[k] || null)) changed[k] = next[k];
  if (!Object.keys(changed).length) return closeCancelForm();
  const keys = Object.keys(changed);
  const scope = readScope(editScope);
  let patch;

  if (scope === "occurrence") {
    patch = { occurrence_overrides: { ...(row.occurrence_overrides || {}), [date]: { ...((row.occurrence_overrides || {})[date] || {}), ...changed } } };
  } else if (scope === "future") {
    const { overrides, changes } = stripFields(row, keys, date);
    patch = { recurrence: withChange({ ...row.recurrence, changes }, date, changed), occurrence_overrides: overrides };
  } else {
    const { overrides, changes } = stripFields(row, keys, null);
    const rule = { ...row.recurrence, changes, ...("time" in changed ? { time: changed.time } : {}) };
    patch = { recurrence: rule, occurrence_overrides: overrides };
    for (const k of ["title", "location", "body"]) if (k in changed) patch[k] = changed[k];
    if ("time" in changed) {
      patch.event_time = storedTime(firstOccurrence(rule), rule.time);
      if (!rule.time || "date_only" in row) patch.date_only = !rule.time;
    }
  }
  if (await saveSeries(patch, "Couldn't save those changes. Try again.")) renderSeriesDetail();
}

// Cancel one date, or this date and everything after it.
async function submitSeriesCancel(reason) {
  const row = currentDetailUpdate;
  const date = detailOccDate;
  const scope = readScope(cancelScope);
  const overrides = { ...(row.occurrence_overrides || {}), [date]: { ...((row.occurrence_overrides || {})[date] || {}), status: "cancelled", cancel_reason: reason } };
  const patch = { occurrence_overrides: overrides };
  if (scope === "future") {
    const cur = row.recurrence.ends?.type === "on" ? row.recurrence.ends.date : null;
    patch.recurrence = { ...row.recurrence, ends: { type: "on", date: cur && cur < date ? cur : date } };
  }
  if (await saveSeries(patch, "Couldn't cancel. Check your connection and try again.")) renderSeriesDetail();
  else { cancelError.textContent = "Couldn't cancel. Check your connection and try again."; cancelError.hidden = false; }
}

async function submitSeriesDelete() {
  const row = currentDetailUpdate;
  const date = detailOccDate;
  const scope = readScope(deleteScope);
  if (scope === "all") return applyChanges({ status: "deleted" }, "delete");
  const patch = scope === "future"
    ? { recurrence: endBefore(row.recurrence, date) }
    : { occurrence_overrides: { ...(row.occurrence_overrides || {}), [date]: { ...((row.occurrence_overrides || {})[date] || {}), status: "deleted" } } };
  if (await saveSeries(patch, "Couldn't delete. Try again.")) renderSeriesDetail();
}

// Put a cancelled date back.
async function restoreOccurrence() {
  const row = currentDetailUpdate;
  const overrides = { ...(row.occurrence_overrides || {}) };
  const ov = { ...(overrides[detailOccDate] || {}) };
  delete ov.status;
  delete ov.cancel_reason;
  if (Object.keys(ov).length) overrides[detailOccDate] = ov;
  else delete overrides[detailOccDate];
  if (await saveSeries({ occurrence_overrides: overrides }, "Couldn't restore that date. Try again.")) renderSeriesDetail();
}

async function openDetail(updateId, { fromHistory = false } = {}) {
  detailId = updateId;
  if (!fromHistory) {
    listScroll = window.scrollY;
    pushLayer("detail", { id: updateId, url: `#post-${updateId}` }); // Back returns to the list
  }
  showDetailView();
  window.scrollTo(0, 0);
  detailSkeleton.hidden = false;
  detailContent.hidden = true;
  hidePanels();

  const { data: update, error } = await supabase.from("updates").select("*").eq("id", updateId).single();

  detailSkeleton.hidden = true;

  if (error || !update || !TYPE_META[update.type]) {
    console.error("Failed to load post", error);
    detailContent.hidden = false;
    detailCardEl.innerHTML = `<div class="empty-state">${icon("i-inbox", { size: 22, stroke: 2.9 })}<div class="title">Couldn't load this post.</div></div>`;
    notesForm.hidden = true;
    detailActionbar.innerHTML = "";
    detailHint.textContent = "";
    return;
  }

  currentDetailUpdate = onItsDate(update);
  detailContent.hidden = false;

  occStrip.hidden = true;
  if (isSeries(update)) {
    detailOccDate = defaultOccurrenceDate(update);
    return renderSeriesDetail();
  }
  renderDetailCard(currentDetailUpdate);
  renderNotes(currentDetailUpdate);
  renderActionBar(currentDetailUpdate);
}

function renderDetailCard(post) {
  // For a repeating post the card shows the date picked in the strip, with the series rule under it.
  const series = isSeries(post);
  const occ = series ? occurrenceOf(post, detailOccDate) : null;
  const update = occ ? { ...occ, pinned: post.pinned } : post;
  const meta = TYPE_META[update.type];
  const statusLabel = update.status === "cancelled" ? "Cancelled" : update.status === "deleted" ? "Deleted" : "Active";

  const chips = [];
  if (update.event_time) {
    chips.push(`<span class="chip">${icon("i-calendar", { size: 14 })}${formatEventDate(update.event_time)}</span>`);
    const time = timeText(update);
    if (time) chips.push(`<span class="chip">${icon("i-clock", { size: 14 })}${time}</span>`);
  }
  if (update.location) chips.push(`<span class="chip">${icon("i-pin", { size: 13 })}${escapeHtml(roomLabel(update.location))}</span>`);
  if (update.pinned) chips.push(`<span class="chip">${icon("i-pushpin", { size: 13 })}Pinned</span>`);

  const reason = update.status === "cancelled" && update.cancel_reason
    ? `<div><div class="detail-meta-label">Reason</div>${escapeHtml(update.cancel_reason)}</div>`
    : "";

  detailCardEl.innerHTML = `
    <div class="hero-card hero-v2${update.status === "cancelled" ? " is-cancelled" : ""}" style="--c:var(--type-${update.type}-hero)">
      <div class="hero-media is-pattern" data-type="${update.type}"><span class="hero-media-icon">${icon(meta.iconId, { size: 24 })}</span></div>
      <div class="hero-body">
        <div class="hero-eyebrow">
          <span class="hero-type"><i></i>${meta.label}</span>${lunchTagHtml(update)}
          <span class="hero-status">${statusLabel}</span>
        </div>
        <h2 class="hero-title">${escapeHtml(update.title)}</h2>
        ${chips.length ? `<div class="hero-chips">${chips.join("")}</div>` : ""}
        ${series ? `<div class="rule-line">${icon("i-repeat", { size: 14 })}${escapeHtml([describeRule(post.recurrence), describeEnds(post.recurrence)].filter(Boolean).join(" · "))}</div>` : ""}
        ${update.body ? `<p class="hero-notes">${escapeHtml(update.body)}</p>` : ""}
        <div class="detail-meta-grid">
          <div><div class="detail-meta-label">Created</div>${formatDateHeading(new Date(post.created_at))} ${formatTime(post.created_at)}</div>
          <div><div class="detail-meta-label">Status</div>${statusLabel}</div>
          ${reason}
        </div>
      </div>
    </div>`;
}

// The notes box always belongs to the post that is open.
function renderNotes(update) {
  const deleted = update.status === "deleted";
  if (isSeries(update)) {
    notesForm.hidden = true; // a repeating post is edited with the Edit form, which asks which dates to change
    return;
  }
  notesInput.value = update.body || "";
  notesInput.disabled = deleted;
  notesForm.querySelector('button[type="submit"]').disabled = deleted;
  notesStatus.textContent = "";
  notesForm.hidden = false;
}

// Pin / Unpin: a cancelled post can't be newly pinned, but one that was already
// pinned can still be unpinned.
function pinButtonHtml(update) {
  if (update.pinned) return `<button type="button" class="btn btn-pin-action" data-action="unpin">${icon("i-pushpin", { size: 15 })}Unpin</button>`;
  if (update.status !== "active") return "";
  return `<button type="button" class="btn btn-pin-action" data-action="pin">${icon("i-pushpin", { size: 15 })}Pin</button>`;
}

function renderActionBar(update) {
  if (isSeries(update)) {
    const occ = occurrenceOf(update, detailOccDate);
    const edit = `<button type="button" class="btn btn-secondary" data-action="edit">Edit</button>`;
    const del = `<button type="button" class="btn btn-delete-action" data-action="delete">Delete</button>`;
    detailActionbar.innerHTML = !occ
      ? del
      : `${pinButtonHtml({ ...update, status: "active" })}${edit}${occ.status === "cancelled"
        ? `<button type="button" class="btn btn-restore-action" data-action="restore-occ">Restore</button>`
        : `<button type="button" class="btn btn-cancel-action" data-action="cancel">Cancel</button>`}${del}`;
    detailHint.textContent = occ
      ? `Repeating post. Changes apply to ${shortDateLabel(detailOccDate)} unless you choose more dates.`
      : "No dates left in this series.";
    return;
  }
  if (update.status === "active") {
    detailActionbar.innerHTML = `
      ${pinButtonHtml(update)}
      <button type="button" class="btn btn-cancel-action" data-action="cancel">Cancel</button>
      <button type="button" class="btn btn-delete-action" data-action="delete">Delete</button>`;
    detailHint.textContent = update.pinned ? "Active, pinned post. Restore is hidden." : "Active post. Restore is hidden.";
  } else if (update.status === "cancelled") {
    detailActionbar.innerHTML = `
      ${pinButtonHtml(update)}
      <button type="button" class="btn btn-delete-action" data-action="delete">Delete</button>`;
    detailHint.textContent = "Cancelled post. Restore is hidden.";
  } else {
    detailActionbar.innerHTML = `<button type="button" class="btn btn-restore-action" data-action="restore">Restore</button>`;
    detailHint.textContent = "Deleted post. Cancel and Delete are hidden.";
  }
}

// ── Staying current ──────────────────────────────────────────────────────
// Coming back to the app (or getting the connection back) brings the screen up to date. The
// iOS home-screen app has no pull-to-refresh, and a phone can sleep for hours with the app open.

function refreshNow() {
  if (!currentUserId || document.visibilityState !== "visible") return;
  if (Date.now() - lastRefreshAt < 20_000) return;
  lastRefreshAt = Date.now();
  if (detailView.hidden) {
    loadEventsAndHeader({ quiet: true });
  } else if (detailId && currentDetailUpdate && panels.every((p) => p.hidden) && !notesForm.contains(document.activeElement)) {
    refreshOpenDetail();
  }
}

async function refreshOpenDetail() {
  const id = detailId;
  const { data } = await supabase.from("updates").select("*").eq("id", id).single();
  if (!data || detailId !== id || !panels.every((p) => p.hidden)) return;
  currentDetailUpdate = onItsDate(data);
  if (isSeries(data)) return renderSeriesDetail();
  renderDetailCard(currentDetailUpdate);
  renderNotes(currentDetailUpdate);
  renderActionBar(currentDetailUpdate);
}

function wireStayCurrent() {
  document.addEventListener("visibilitychange", refreshNow);
  window.addEventListener("focus", refreshNow);
  window.addEventListener("online", () => { lastRefreshAt = 0; refreshNow(); });
  window.addEventListener("pageshow", (e) => { if (e.persisted) { lastRefreshAt = 0; refreshNow(); } });
  setInterval(() => { lastRefreshAt = 0; refreshNow(); }, 10 * 60_000);
}
