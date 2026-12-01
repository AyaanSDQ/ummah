// Settings page: lunch periods, and the background colour (remembered on this device).
import { setSegmented, wireSegmented } from "./shared.js?v=38";
import { getPrefs, setPref, syncPrefs, hasChosenLunches } from "./lunch.js?v=1";

const BACKGROUNDS = [
  { id: "lavender", label: "Lavender", color: "#6b3fa8" },
  { id: "sky", label: "Sky", color: "#3b82c4" },
  { id: "mint", label: "Mint", color: "#2f9d6f" },
  { id: "rose", label: "Rose", color: "#d6487e" },
  { id: "sand", label: "Sand", color: "#c79a3b" },
  { id: "white", label: "Clean", color: "#4a4a58" },
];
const box = document.getElementById("bg-swatches");
const get = () => { try { return localStorage.getItem("ummah-bg") || "lavender"; } catch { return "lavender"; } };

function apply(id) {
  if (id === "lavender") delete document.documentElement.dataset.bg;
  else document.documentElement.dataset.bg = id;
  try { localStorage.setItem("ummah-bg", id); } catch {}
  box?.querySelectorAll("button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.id === id)));
}

// Picking a background crossfades the whole page into the new colours (the same fade as moving
// between pages) instead of snapping. Browsers without view transitions just switch.
function choose(id) {
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(() => apply(id));
  else apply(id);
}

if (box) {
  box.innerHTML = BACKGROUNDS.map((b) => `<button type="button" role="radio" class="swatch" data-id="${b.id}" aria-label="${b.label}" aria-checked="false"><i style="--sw:${b.color};background:${b.color}"></i><span>${b.label}</span></button>`).join("");
  box.addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b && b.getAttribute("aria-checked") !== "true") choose(b.dataset.id); });
  apply(get());
}

// ── Lunch periods (the public app only) ──
const lunchBox = document.getElementById("lunch-settings");
if (lunchBox) {
  const hint = document.getElementById("lunch-hint");
  const intro = hint.textContent;
  const groups = [...lunchBox.querySelectorAll("[data-lunch]")];
  const show = () => groups.forEach((g) => setSegmented(g, getPrefs()[g.dataset.lunch]));

  groups.forEach((g) => wireSegmented(g, async (value) => {
    const saved = await setPref(g.dataset.lunch, value);
    if (!saved) hint.textContent = "Saved on this device. It will be backed up when the connection allows.";
    else hint.textContent = hasChosenLunches() ? "Saved." : "Saved. Choose your other lunch too.";
  }));
  document.addEventListener("lunchchange", show);
  // Leaving Settings puts the explanation back.
  document.addEventListener("panelshow", (e) => { if (e.detail.name !== "settings") hint.textContent = intro; });
  show();
  syncPrefs();
}
