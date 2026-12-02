# Ummah launch video: script (45 seconds)

| | |
|---|---|
| **Format** | Vertical 9:16, 1080 × 1920, 45.0 seconds |
| **Words** | On-screen text only. No voiceover and no music. |
| **Sound** | Sound effects only (see the Sound column and the mix notes) |
| **Voice** | The MSA speaking as "we" |
| **Release** | **Monday, December 7, 2026** |
| **Address** | **ummahnchs.web.app** |
| **Audience** | High school students |

The video must also work with the sound off. Sounds add to it but never carry meaning.

## 1. The script and timeline

Each card stays on screen for 0.6 s (fades in and out) plus 0.33 s per word, which is about 3 words a second. The hook, the storage payoff and the brand moments get a little extra time. There is a 0.4 s soft dissolve between beats. The last frame holds for 4.3 s so the address can be read. The densest card runs about 2.5 words a second.

| Time | Beat | On-screen text | Visual | Sound |
|---|---|---|---|---|
| 0:00.0–0:02.6 | 1. Hook | **Which room is jumu'ah prayer?** | Plain background, text only | Faint room tone starts. One soft key-tap per word as the question types in. |
| 0:02.6–0:06.2 | 1. Problem | **Our updates were hard to follow. That's on us.** | Same background | Low, soft "bonk" on "That's on us." |
| 0:06.6 | 2. What you did | **You text a friend.** | Three lines stacking one by one | Generic message "pop" |
| 0:07.9 | 2 | **You dig through StudentSquare.** | | Paper-shuffle rustle |
| 0:09.2–0:10.8 | 2 | **You scroll Instagram.** | | Quick thumb-flick swipes |
| 0:11.2–0:13.4 | 3. Pivot | **We built an easier way.** | Text only | Rising soft whoosh underneath |
| 0:13.4–0:15.4 | 3. Reveal | **Ummah** (logo tile appears, then the wordmark wipes in) | Logo animation | Bright chime as the tile lands, airy swipe as the wordmark wipes in |
| 0:15.8–0:18.4 | 4. What it does | **See where and when prayer is.** | Phone showing the Today screen | Soft glass tap as the card appears |
| 0:18.4–0:20.4 | 4 | **No more asking around.** | Same phone | Short "sweep away" swish |
| 0:20.4–0:23.0 | 4 | **Plans change? You'll see it instantly.** | Cancelled notice appears | Small blip as the notice drops in |
| 0:23.0–0:25.6 | 4 | **Turn on alerts if you want.** | Notification banner slides down | Gentle notification ding |
| 0:26.0–0:28.9 | 5. Storage | **No app store. Just open the link.** | Someone opens their phone | Phone unlock click |
| 0:28.9–0:31.5 | 5 | **Add it to your home screen.** | They tap the icon and the app opens | Tap, then a "pop" as the icon appears |
| 0:31.5–0:33.9 | 5 | **Smaller than one photo.** | Icon next to a photo thumbnail | Camera shutter on the photo, then a tiny "pff" as the icon shrinks beside it |
| 0:34.3 | 6. Trust | **No account.** | Three lines stacking | Even tick, like checking something off |
| 0:35.3 | 6 | **No ads.** | | Tick |
| 0:36.3–0:37.3 | 6 | **No personal info.** | | Tick |
| 0:37.7–0:40.7 | 7. Sign-off | **Ummah** logo, then **Free. Out Monday, Dec 7.** | End card | Same chime as the first logo reveal, shorter |
| 0:40.7–0:45.0 | 7 | Black pill-shaped button: **ummahnchs.web.app** | Same card, nothing moving | One click on the button, then silence |

About 81 words in total. Alerts only work from the Home Screen version on iPhone. Beat 5 follows beat 4 for that reason.

## 2. Sound mix notes

- Use generic message, notification and shutter sounds, not the real iPhone or Instagram ones.
- Keep every effect quieter than the logo chime, so that stays the loudest moment.
- Keep faint room tone under the whole video so cuts never feel dead. End in silence so the address can be read.
- Sources: Freesound (filter to CC0), Pixabay, Zapsplat. Check each file's license before using it.

## 3. Look and feel (carried over from the earlier brief)

- **Background:** warm cream `#F8F4EE` with soft blurred glows, peach `#F7CFB4` top-left and lavender `#BEA8EE` bottom-right, drifting very slowly. One idea per screen, centred, with lots of empty space.
- **Colours:** brand purple `#5B2E91`, ink `#17141C` for headlines, grey `#6B6573` for supporting text.
- **Type:** Inter. Headlines heavy (800), tightly set, two stacked lines at most. Sentence case.
- **Motion:** eased, no bounce, no whip pans, no spinning. Text rises gently and fades in. Phones float upright with a slow push-in. Same background in every shot.
- **Logo:** `assets/icons/icon-512.png` (a purple rounded tile with a white crescent and star). Don't redraw it.
- **Avoid:** neon, lens flares, stock people, mosque or prayer imagery, fast cuts, shaky camera, cartoon styles.

## 4. Claims checklist

| Line | Basis | Status |
|---|---|---|
| "Our updates were hard to follow" | The spec: updates were scattered across Instagram, StudentSquare and email, and changes didn't reach students in time | OK |
| "You text a friend / dig through StudentSquare / scroll Instagram" | The first part is the team's own observation of friends. The other two are where the MSA posts. | OK, a generalisation |
| "See where and when prayer is" | The Today card shows room, building and time | OK |
| "You'll see it instantly" | New and changed posts appear live while the app is open (`reader.js`, `calendar.js`) | OK for the app. Push alerts only reach people who turned them on. |
| "Turn on alerts if you want" | Notifications are optional and asked once. iPhone needs the Home Screen version. | OK |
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

## 6. Measuring traffic (nothing to change in the app)

These already work and need no code or privacy-policy change:

| Where | What you get |
|---|---|
| Firebase console → Hosting → Usage | Request counts and data transferred over time. No visitor numbers. |
| OneSignal dashboard | How many people turned notifications on, and how many opened each one |
| Supabase dashboard → Reports | API requests per day, roughly one burst per app open |
| Count of rows in `reader_lunch_preferences` | How many people picked a lunch |

Google Analytics is **not used for now**. The team will ask Adam about it later. The privacy page currently says "no analytics" in three places, so it must be updated first, and the "No personal info" line rechecked.

## 7. Open items

- Test the app on a school Chromebook behind the school's web filter, then decide whether to mention it.
- Confirm the real jumu'ah room before filming any screen.
- Decide who edits the video, and which platform it goes to first (Instagram Reels or Stories).
- Ask Adam about Google Analytics.
