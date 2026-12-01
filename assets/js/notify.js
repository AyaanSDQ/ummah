import { getPrefs } from "./lunch.js?v=1";

// Public OneSignal App ID — a public identifier meant to ship in client
// code (same trust model as the Supabase anon key), not a secret.
const ONESIGNAL_APP_ID = "73a18eab-2f8d-4909-8005-72bb95c080e5";

// Set once the person has answered the first-launch question (either button), so it is asked once.
const ASKED_KEY = "ummah-notify-asked";
let started = null; // the shared OneSignal start-up (declared up here: the code just below runs at once)

const sw = document.getElementById("notify-switch");
const hint = document.getElementById("notify-hint");
const offBtn = document.getElementById("notify-off");

// Push only works on iOS when launched from the home screen icon, so the switch is only
// live there; elsewhere it explains why it is off.
if (sw) {
  if (supportsPush() && (!isIOS() || isInstalledApp())) initNotifySwitch();
  else if (hint) hint.textContent = isIOS() ? "On iPhone, add Ummah to your Home Screen first to turn this on." : "This browser doesn't support notifications.";
}

// The first time the app is opened somewhere notifications can work (any supporting browser; on
// iPhone only the Home Screen app), ask once whether to turn them on. Either answer is remembered,
// as is using the Settings switch, so it is not asked again. It does not wait for the notification
// service to load, so a slow or failing service can no longer keep the question from appearing.
if (supportsPush() && (!isIOS() || isInstalledApp()) && Notification.permission === "default" && !alreadyAsked()) {
  setTimeout(showFirstLaunchPrompt, 800); // let the page finish appearing first
}

function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

// "Running as the installed app", on every platform. Android and Windows can open an installed app in
// any of these display modes, depending on the browser and the window; iPhone reports it with
// navigator.standalone; an Android app opened from a Play Store wrapper reports an android-app referrer.
function isInstalledApp() {
  const modes = ["standalone", "fullscreen", "minimal-ui", "window-controls-overlay"];
  return modes.some((m) => window.matchMedia(`(display-mode: ${m})`).matches)
    || window.navigator.standalone === true
    || document.referrer.startsWith("android-app://");
}

function supportsPush() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function alreadyAsked() {
  try { return localStorage.getItem(ASKED_KEY) === "1"; } catch { return false; }
}

function markAsked() {
  try { localStorage.setItem(ASKED_KEY, "1"); } catch {}
}

// One OneSignal start-up shared by the Settings switch and the first-launch question.
function startOneSignal() {
  if (started) return started;
  started = new Promise((resolve, reject) => {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal) => {
      try {
        await OneSignal.init({
          appId: ONESIGNAL_APP_ID,
          // Reuse our own app-shell service worker (sw.js imports OneSignal's worker). Both values
          // come from the page's own address so they follow the folder the site lives in.
          serviceWorkerPath: new URL("sw.js", location.href).pathname.slice(1),
          serviceWorkerParam: { scope: new URL("./", location.href).pathname },
        });
        resolve(OneSignal);
      } catch (err) {
        reject(err);
      }
    });
  });
  return started;
}

async function initNotifySwitch() {
  // If the notification service never answers (blocked, offline, wrong site), say so instead of "Checking...".
  const giveUp = setTimeout(() => { if (hint) hint.textContent = "Notifications aren't available right now."; }, 8000);
  let OneSignal;
  try {
    OneSignal = await startOneSignal();
  } catch (err) {
    console.error(err);
    clearTimeout(giveUp);
    if (hint) hint.textContent = "Notifications aren't available right now.";
    return;
  }
  clearTimeout(giveUp);

  const subscribed = () => Notification.permission === "granted" && OneSignal.User.PushSubscription.optedIn === true;

  function render() {
    if (Notification.permission === "denied") {
      sw.checked = false;
      sw.disabled = true;
      hint.textContent = "Blocked in your browser settings for this site.";
    } else {
      sw.disabled = false;
      sw.checked = subscribed();
      hint.textContent = sw.checked ? "On. You'll be told when something is posted." : "Off. Turn on to hear about new updates and cancellations.";
    }
    if (offBtn) offBtn.disabled = !subscribed();
  }

  if (offBtn) offBtn.addEventListener("click", async () => {
    offBtn.disabled = true;
    try { await OneSignal.User.PushSubscription.optOut(); } catch (err) { console.error(err); }
    render();
  });

  sw.addEventListener("change", async () => {
    markAsked(); // a choice made here counts as the answer too
    sw.disabled = true;
    try {
      if (sw.checked) {
        if (Notification.permission === "default") await OneSignal.Notifications.requestPermission();
        if (Notification.permission === "granted") await OneSignal.User.PushSubscription.optIn();
      } else {
        await OneSignal.User.PushSubscription.optOut();
      }
    } catch (err) {
      console.error(err);
    }
    render();
  });

  OneSignal.User.PushSubscription.addEventListener("change", render);
  render();

  // A prayer for one lunch is pushed only to that lunch, so a subscribed reader's choice is
  // attached to their subscription. Administrators have no lunch choice (no lunch settings).
  if (document.getElementById("lunch-settings")) {
    const tag = () => {
      if (!subscribed()) return;
      const { regular, wednesday } = getPrefs();
      const tags = { lunch_regular: regular, lunch_wed: wednesday };
      for (const [key, value] of Object.entries(tags)) {
        try {
          if (value) OneSignal.User.addTag(key, value);
          else OneSignal.User.removeTag(key);
        } catch (err) {
          console.error(err);
        }
      }
    };
    document.addEventListener("lunchchange", tag);
    OneSignal.User.PushSubscription.addEventListener("change", tag);
    tag();
  }
}

// ── First-launch question ────────────────────────────────────────────────

function showFirstLaunchPrompt() {
  if (document.getElementById("notify-sheet")) return;
  const el = document.createElement("div");
  el.id = "notify-sheet";
  el.className = "sheet-backdrop";
  el.innerHTML = `
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="notify-sheet-title">
      <div class="sheet-icon" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></div>
      <h2 class="sheet-title" id="notify-sheet-title">Enable notifications?</h2>
      <p class="sheet-copy">Get told the moment a prayer, event or cancellation is posted. You can change this any time in Settings.</p>
      <p class="sheet-note" id="notify-sheet-note" role="status" hidden></p>
      <div class="sheet-actions">
        <button type="button" class="btn btn-primary btn-lg" id="notify-sheet-yes">Enable Notifications</button>
        <button type="button" class="btn btn-secondary btn-lg" id="notify-sheet-no">Not Now</button>
      </div>
    </div>`;
  document.body.appendChild(el);

  const yes = el.querySelector("#notify-sheet-yes");
  const no = el.querySelector("#notify-sheet-no");
  const note = el.querySelector("#notify-sheet-note");
  yes.focus({ preventScroll: true });

  const close = () => {
    el.classList.add("is-leaving"); // fades out (app.css), then goes
    setTimeout(() => el.remove(), 220);
  };

  // Keyboard: Escape is "Not Now", and Tab stays inside the question while it is open.
  el.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !no.disabled) return no.click();
    if (e.key !== "Tab") return;
    const buttons = [yes, no].filter((b) => !b.hidden && !b.disabled);
    if (!buttons.length) return;
    e.preventDefault();
    const at = buttons.indexOf(document.activeElement);
    buttons[(at + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
  });

  no.addEventListener("click", () => { markAsked(); close(); });

  yes.addEventListener("click", async () => {
    yes.disabled = no.disabled = true;
    yes.textContent = "Turning on…";
    markAsked(); // answered: it is not asked again, whatever happens next
    try {
      // Ask the browser straight from the tap: Safari refuses the question once the tap is "old",
      // which it can be by the time the notification service has loaded.
      if (Notification.permission === "default") await Notification.requestPermission();
      if (Notification.permission === "granted") {
        // A blocked or unreachable service never answers, so don't wait on it for ever.
        const OneSignal = await Promise.race([
          startOneSignal(),
          new Promise((_, reject) => setTimeout(() => reject(new Error("Notification service did not answer")), 10000)),
        ]);
        await OneSignal.User.PushSubscription.optIn();
      }
    } catch (err) {
      console.error(err);
      note.textContent = "Notifications couldn't be turned on right now. You can try again from Settings.";
      note.hidden = false;
      yes.hidden = true;
      no.disabled = false;
      no.textContent = "OK";
      return;
    }
    close();
  });
}
