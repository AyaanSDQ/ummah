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
- **Motion:** see section 4.
- **Logo:** `assets/icons/icon-512.png` (a purple rounded tile with a white crescent and star). Don't redraw it.
- **Avoid:** neon, lens flares, stock people, mosque or prayer imagery, fast cuts, shaky camera, cartoon styles, wipes that cut through letters, oversized highlights, empty or loading screens.

## 4. Animation style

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
