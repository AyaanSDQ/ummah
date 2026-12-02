# Ummah launch video: script (30 seconds)

| | |
|---|---|
| **Format** | Vertical 9:16, 1080 × 1920, 30.0 seconds |
| **Words** | On-screen text only. No voiceover and no music. |
| **Sound** | Sound effects only (see the Sound column and the mix notes) |
| **Voice** | The MSA speaking as "we" |
| **Release** | **Monday, December 7, 2026** |
| **Address** | **ummahnchs.web.app** |
| **Audience** | High school students |

The video must also work with the sound off. Sounds add to it but never carry meaning.

## 1. The script and timeline

Each card stays on screen for 0.6 s (fades in and out) plus 0.33 s per word, which is about 3 words a second. The hook, the storage payoff and the brand moments get a little extra time. There is a 0.2 s soft dissolve between beats. The last frame holds for 3.3 s so the address can be read. The densest cards run about 2.8 words a second. That is the limit, so don't squeeze further.

| Time | Beat | On-screen text | Visual | Sound |
|---|---|---|---|---|
| 0:00.0–0:02.4 | 1. Hook | **Which room is jumu'ah prayer?** | Plain background, text only | Faint room tone starts. One soft key-tap per word as the question types in. |
| 0:02.4–0:04.9 | 1. Problem | **Our updates were hard to follow.** | Same background | Low, soft "bonk" |
| 0:05.1–0:08.5 | 2. What you did | **You text friends.** (5.1) → **You dig through StudentSquare and Instagram.** (6.1) | Each line fades up (0.3 s). The first stays still while the second arrives. | Message "pop", then paper rustle and thumb flicks |
| 0:08.7–0:11.3 | 3. Pivot | **So we built** + the **Ummah** logo lockup replaces the last word | The text holds still. The logo tile fades in and settles, then the wordmark wipes in left to right with a soft edge and ends fully drawn. | Rising soft whoosh, then a bright chime as the tile lands |
| 0:11.5–0:15.1 | 4. What it does | **See where and when prayer is.** (11.5) → **No more asking around.** (13.0) | Phone floats in (fade and slow rise, 0.6 s) already showing the full Today screen, then a slow push-in | Soft glass tap, then a short "sweep away" swish |
| 0:15.1–0:17.6 | 4 | **Plans change? You'll see it instantly.** | Only the cancelled notice moves: it slides down inside the phone (0.3 s) | Small blip as the notice drops in |
| 0:17.8–0:21.8 | 5. Storage | **No app store. Just open the link.** (17.8) → **Smaller than one photo.** (19.7) | Someone opens their phone and taps the icon, then the icon sits next to a photo thumbnail | Phone unlock click, tap and "pop", camera shutter, then a tiny "pff" as the icon shrinks |
| 0:22.0–0:24.5 | 6. Trust | **No account.** (22.0) → **No ads.** (22.7) → **No personal info.** (23.4) | Each line fades up, 0.7 s apart. Earlier lines stay put. | Three even ticks, like checking things off |
| 0:24.7–0:26.7 | 7. Sign-off | Logo + **Free. Out Monday, Dec 7.** | End card | Short logo chime, same as the first reveal |
| 0:26.7–0:30.0 | 7 | Black pill-shaped button: **ummahnchs.web.app** (held 3.3 s) | Same card, nothing moving | One click on the button, then silence |

About 63 words in total.

**Left out on purpose, and what each costs**

| Not in the video | Cost | If you want it back |
|---|---|---|
| "That's on us." after the problem line | Less ownership of the problem, a slightly colder tone | Add it for about 1 second |
| "Turn on alerts if you want." | The video doesn't say alerts are optional | Swap "No more asking around." for "Alerts are optional." |
| "Add it to your home screen." | The step is shown, not written. iPhone users need it for alerts to work. | It costs 2.6 s, so something else would have to go |

## 2. Sound mix notes

- Use generic message, notification and shutter sounds, not the real iPhone or Instagram ones.
- No music. Sound effects only.
- Land each sound on the frame where its thing arrives, within about 2 frames.
- Keep every effect quieter than the logo chime, so that stays the loudest moment. Peak effects around -12 dBFS and the chime around -6 dBFS, so nothing gets near 0.
- Keep faint room tone under the whole video so cuts never feel dead. End in silence so the address can be read.
- Sources: Freesound (filter to CC0), Pixabay, Zapsplat. Check each file's license before using it.

## 3. Look and feel

- **Background:** warm cream `#F8F4EE` with soft blurred glows, peach `#F7CFB4` top-left and lavender `#BEA8EE` bottom-right, drifting very slowly. One idea per screen, centred, with lots of empty space.
- **Colours:** brand purple `#5B2E91`, ink `#17141C` for headlines, grey `#6B6573` for supporting text.
- **Type:** Inter. Headlines heavy (800), tightly set, two stacked lines at most. Sentence case.
- **Motion:** see section 3b.
- **Logo:** `assets/icons/icon-512.png` (a purple rounded tile with a white crescent and star). Don't redraw it.
- **Avoid:** neon, lens flares, stock people, mosque or prayer imagery, fast cuts, shaky camera, cartoon styles, wipes that cut through letters, oversized highlights, empty or loading screens.

## 3b. Animation style

In priority order:

1. **One thing moves at a time.** Text first, then the phone, then the next text. Never change the headline, the phone's size and the screen all at once. A card that is held stays completely still until it leaves.
2. **Text enters whole.** Each line fades in while rising about 12 px over 0.3 s, and leaves with a 0.2 s fade. It never slides after it has arrived. Don't wipe through the middle of a letter. A wipe is only for the wordmark: left to right, soft edge, ending fully drawn.
3. **Easing.** Ease-out for things arriving, ease-in-out for things moving. No bounce, no overshoot, no whip pans, no spinning.
4. **Phones.** A phone keeps one size for its whole beat. It enters with a fade and a 0.6 s rise, then a slow push-in of about 3%. Screens change with a 0.3 s cross-fade. Never show a loading or empty screen: record after the app has fully loaded. Every screen holds at least 1.2 s before anything changes.
5. **Highlights and callouts.** A highlight is exactly the size of what it marks. A callout, such as the notification banner, enters from the top, stays inside the phone's width and the safe zone, and never covers what it refers to.
6. **One background throughout.** No cuts between light and dark. Soft 0.2 s dissolves between beats.
7. **Logo.** The tile fades in and settles with no bounce. The wordmark wipes in only after the tile has stopped. The end card repeats the same reveal, shorter.
8. **Opening.** The first frame already shows the question. No blank or teaser frames before it.
9. **End card.** Text fades up, then everything holds perfectly still for the last 3.3 s.

## 4. Claims checklist

| Line | Basis | Status |
|---|---|---|
| "Our updates were hard to follow" | The spec: updates were scattered across Instagram, StudentSquare and email, and changes didn't reach students in time | OK |
| "You text friends. You dig through StudentSquare and Instagram." | The first part is the team's own observation of friends. The other two are where the MSA posts. | OK, a generalisation |
| "See where and when prayer is" | The Today card shows room, building and time | OK |
| "You'll see it instantly" | New and changed posts appear live while the app is open (`reader.js`, `calendar.js`) | OK for the app. Push alerts only reach people who turned them on. |
| "No app store. Just open the link." | It's a web app that installs from the link | OK |
| "Smaller than one photo" | The app's own files total **0.55 MB** (36 cached files, 566,869 bytes, measured 2026-12-01). The team's test photos were 1.71 MB, 1.74 MB and over 3 MB. | OK. Google Fonts and the OneSignal script load from their own servers and weren't counted, but they are small. |
| "No account." | Readers never sign up. Only executives log in. | OK |
| "No ads." | Privacy policy and code | OK |
| "No personal info." | The app never asks for name, email, phone or school ID, and never uses location. Notification users get an anonymous device ID, and a lunch choice is saved under a random ID, only if the user chooses. | OK. Recheck if analytics or a counter is ever added. |
| "Free" | No cost for readers | OK |
| "Out Monday, Dec 7" | December 7, 2026 is a Monday | Confirmed by the team |

**Deliberately not claimed**
- "No tracking": it's true today, but the line would be wrong if analytics is added later.
- "Works on school Chromebooks": not tested, and the school's web filter may interfere.
- "Takes nothing of your storage": false. It takes under 1 MB.

## 5. Production notes

- **Safe zones.** Instagram covers the top and bottom of a vertical video with its own buttons and captions. Keep all text and the address button inside the middle of the frame, roughly out of the top 14% and bottom 35%. Check Instagram's current guide.
- **Visuals.** Use real screen recordings of the app plus one filmed shot of a hand opening a phone. Starting images are in `promo-video/raw-screens/` (not committed): `today_hero.png`, `today_changes.png`, `calendar.png`, `logo.svg`.
- **Don't post demo content on the live site.** Every new live post sends a push notification to every subscriber. Use the saved screenshots or a local copy.
- **Sample content.** The room number and the cancelled event on screen are made up. Show the real jumu'ah room or keep the details generic, so nobody turns up in the wrong place. A cancelled event shouldn't look like a real announcement.
- **Editing.** Assemble it in a phone or desktop editor such as CapCut. Check it with the sound off, and check text contrast on a phone.
- **Export and sharing.** Export the master at 1080 × 1920, 30 fps, H.264. Don't pass the master through WhatsApp: it recompresses video to about 480 × 848, which blurs small text. Share it through Drive, AirDrop or a direct upload.

## 6. Measuring traffic (nothing to change in the app)

These already work and need no code or privacy-policy change:

| Where | What you get |
|---|---|
| Firebase console → Hosting → Usage | Request counts and data transferred over time. No visitor numbers. |
| OneSignal dashboard | How many people turned notifications on, and how many opened each one |
| Supabase dashboard → Reports | API requests per day, roughly one burst per app open |
| Count of rows in `reader_lunch_preferences` | How many people picked a lunch |

Reading these counts is not tracking people. The lunch count is the number of choices users chose to save, under random IDs, and the privacy page already discloses it. It counts devices, not people, so one person on two devices counts twice. The video never says "no tracking", so none of this conflicts with it.

Google Analytics is **not used for now**. The team will ask Adam about it later. The privacy page currently says "no analytics" in three places, so it must be updated first, and the "No personal info" line rechecked.

## 7. Open items

- Test the app on a school Chromebook behind the school's web filter, then decide whether to mention it.
- Confirm the real jumu'ah room before filming any screen.
- Decide who edits the video, and which platform it goes to first (Instagram Reels or Stories).
- Ask Adam about Google Analytics.
