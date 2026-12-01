<div align="center">

<img src="assets/icons/logo.svg" alt="Ummah logo" width="96" height="96">

# Ummah

**A simple, beautiful app for any Muslim Students Association: prayers, events and announcements in one place.**

A fast, phone-first web app. Install it to your home screen, get a push when something new is posted, and check the calendar in two taps.

![License: MIT](https://img.shields.io/badge/license-MIT-5b2e91?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-installable-5b2e91?style=flat-square)
![Static site](https://img.shields.io/badge/stack-HTML%20%C2%B7%20CSS%20%C2%B7%20JS-7a49b8?style=flat-square)
![Supabase](https://img.shields.io/badge/backend-Supabase-3ecf8e?style=flat-square)
![Push](https://img.shields.io/badge/push-OneSignal-e54b4d?style=flat-square)

</div>

<p align="center">
  <img src="docs/screenshots/updates.jpg" alt="Updates feed with a featured announcement" width="270">
  &nbsp;&nbsp;
  <img src="docs/screenshots/calendar.jpg" alt="Calendar with three events on one day" width="270">
</p>

---

## Features

- **Updates feed**: a featured post up top, then everything else for the day. Announcements, prayers and socials each have their own look, with badges for *Important*, *Urgent* and *Pinned*.
- **Lunch A / B**: readers pick their lunch (Wednesday separately) in Settings; a prayer posted for one lunch shows, and notifies, only that lunch.
- **Flexible times**: a post needs a date but the time is optional.
- **Calendar**: a clean month view with a dot-and-chip summary per day, a list view, swipe between months, and a "Next up" hint on empty days.
- **Room numbers**: locations are shown as rooms, with the building worked out from the room (2105 is in Building 2; a room starting with A and a number, like A101, is in Building A; North Creek has Buildings 1, 2, 3 and A).
- **Install and push**: works offline as a PWA, and sends a push notification when a post goes up or is cancelled.
- **Admin login**: officers sign in with a username and password, then post, edit, cancel or delete updates.
- **Feedback**: students can leave quick ratings and notes on events that ask for them.
- **Built for phones**: floating bottom navigation that tucks away while you scroll, large tap targets, light haptics, and gentle motion.

## Tech

| Piece | What it uses |
| --- | --- |
| Front end | Plain HTML, one CSS file, vanilla ES modules (no build step) |
| Data | [Supabase](https://supabase.com): Postgres, Row Level Security, Realtime |
| Push | [OneSignal](https://onesignal.com) via a Supabase Edge Function |
| Offline | Service worker with a versioned shell cache |
| Type | Plus Jakarta Sans |

## Project layout

```
index.html        Updates feed and Calendar (two sections of one page, switched without loading)
exec.html         Administrative login and posting; also holds the View section
calendar.html     Old link: redirects to index.html#calendar
view.html         Old link: redirects to exec.html#view
privacy.html      Privacy Policy
terms.html        Terms of Use
sw.js             Service worker (bump CACHE_NAME when assets change)
firebase.json     Firebase Hosting settings (publishes dist/)
scripts/          build-site.mjs: builds dist/ from the website files
manifest.json     PWA manifest
assets/
  css/app.css     All styles and design tokens
  js/             reader, calendar, exec, nav (section switching), shared helpers, icons, motion
  icons/          Logo and app icons
  img/            Geometric pattern art
supabase/
  migrations/     Database schema, policies, triggers
  functions/      notify-post edge function
  SAMPLE-POSTS.sql   Optional demo posts
  ADMIN-ACCOUNTS.md  How to create officer logins
design/           Design spec
```

## Publishing on Firebase Hosting

The site is a plain folder of files. `scripts/build-site.mjs` copies only the website files into `dist/` (so `.env`, `supabase/` and `docs/` can never be published), and `firebase.json` publishes `dist/`. The Firebase project is `ummahnchs` (see `.firebaserc`).

```
node scripts/build-site.mjs
firebase deploy --only hosting
```

Pushing to `main` does this automatically: `.github/workflows/firebase-hosting-merge.yml` builds `dist/` and deploys it, using the `FIREBASE_SERVICE_ACCOUNT_UMMAHNCHS` secret in the GitHub repository settings. The live site is <https://ummahnchs.web.app/>. The old GitHub Pages address serves only a redirect page, from the `legacy-redirect` branch.

The service worker, the HTML pages and the manifest are sent with `Cache-Control: no-cache`, so a new version reaches installed apps quickly.

## Make it yours

Ummah is built to be reused by any MSA. To brand it for your school or chapter:

- Change the name and colors: edit the `--brand` tokens at the top of `assets/css/app.css`, the strings in the HTML pages, and `manifest.json`.
- Swap the logo and icons in `assets/icons/`.
- Update the contact details and legal text in `privacy.html` and `terms.html`.
- Point `assets/js/config.js` at your own Supabase project.

## Run it locally

It is a static site, so any file server works:

```bash
python -m http.server 8080
```

Then open <http://localhost:8080>.

## Set up the backend

1. Create a Supabase project and put its URL and anon key in `assets/js/config.js`.
2. Apply the migrations in `supabase/migrations/` in order (SQL editor or `supabase db push`).
3. Create officer accounts by following [`supabase/ADMIN-ACCOUNTS.md`](supabase/ADMIN-ACCOUNTS.md). Officers sign in with a username, not an email.
4. *(Optional)* Add demo content by running [`supabase/SAMPLE-POSTS.sql`](supabase/SAMPLE-POSTS.sql) once. It turns push notifications off while it inserts so nobody gets pinged.
5. *(Optional)* Deploy the `notify-post` function and add your OneSignal keys to enable push.

## Changing assets

Every asset is loaded with a `?v=N` query string and listed in the service worker's precache. When you edit a CSS or JS file, bump its `?v=` in the HTML files and in `sw.js`, and bump `CACHE_NAME`, so phones pick up the new version.

## Design

Purple (`#5b2e91`) on a very light lilac page, frosted-glass surfaces, and Islamic geometric patterns used sparingly. The full spec lives in [`design/UMMAH-DESIGN-SPEC.md`](design/UMMAH-DESIGN-SPEC.md).

## Privacy

The app collects no personal data from readers. A lunch choice is saved under a random ID that is not linked to a name or account. Feedback is anonymous. See the [Privacy Policy](privacy.html) and [Terms of Use](terms.html).

## License

Released under the [MIT License](LICENSE). Use it, change it, and share it with your own MSA.

```text
MIT License

Copyright (c) 2026 Ummah

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

<div align="center">

Made by students, for our community.

&copy; 2026 Ummah

</div>
