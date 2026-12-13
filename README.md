# lull

A distraction-free player for music **you** pick. Static web app, no backend, no analytics, no build step.

## Run it

```bash
cd lull
python -m http.server 8000 --bind 127.0.0.1
# open http://localhost:8000   (NOT http://127.0.0.1:8000, see below)
```

YouTube rejects embeds on raw-IP origins such as `127.0.0.1` and shows "Video unavailable" (error 150/153). `localhost` works. The app offers a one-click switch if you open it on an IP. The library is stored per origin, so items added on `127.0.0.1` won't appear on `localhost`. Re-add them, or use export/import.

Opening `index.html` straight from disk (`file://`) works for local files, but YouTube embeds need a real http origin, so use the server. YouTube also rejects embeds that send no `Referer` (error 153, "Video unavailable"), so keep the `strict-origin-when-cross-origin` referrer meta in `index.html`. It sends only `http://localhost:8000`, never the full URL.

## What it does

- **Stations:** the row at the bottom. It ships with **focus** (Lucid State-style ambient flow mixes), **macroblank**, **minecraft** and **calm** presets (34 long YouTube mixes, each one checked to embed). Your own tags show up as extra stations. Tap a station to start it. Shuffle is on by default.
- **Two sources:** YouTube links (paste one per line) and your own audio files (drag & drop or tap to pick; mp3/flac/ogg/m4a/wav). Accepted link forms: `watch?v=`, `youtu.be/`, `/shorts/`, `/embed/`, `/live/`, `music.youtube.com`, scheme-less (`m.youtube.com/watch?v=…`), or a bare 11-character ID. A `watch?v=X&list=Y` link adds only video X. Playlist-only links are not supported yet.
- **Cover card:** the mix's artwork sits above the title over a softly blurred wash of itself. Tap it, or press Z, to jump straight into focus view.
- **Calm UI:** while music plays, the controls fade out after 4 s. After 12 s the title fades too and the mix's artwork (the YouTube thumbnail) fills the screen. With **video** on, the video itself shows in full instead. Move the mouse, press a key or tap to bring the UI back. On touch, that first tap only wakes the UI and never hits an invisible button. The settings button (sliders icon) opens volume, brown noise, the focus timer, shuffle, video backdrop, keep-screen-on and fullscreen.
- **Colours follow the music:** lull samples each mix's artwork and takes three colours from it. Those drive the slowly drifting background fields, the accent (progress bar, station pill, play ring) and the tinted base colour. Every change glides over about 3 s. Local files get a stable palette derived from their title. The phone browser bar takes the same colour.
- **Responsive:** laptop, phone portrait and landscape, and foldables. On phones the settings and library open as bottom sheets, and iPhone notch/home-bar safe areas are respected.
- **Failure handling:** an item that won't play is skipped. After one full pass of failures the player stops. Pressing pause always wins, even mid-skip.
- **Brown-noise layer** generated in the browser with Web Audio.
- **Focus timer** (25/50/90 min). It counts down only while music is playing. When it ends, the music fades out, pauses, and a soft chime plays.
- **Keep screen on** (Wake Lock API) for long sessions on phones.
- **Resume:** after a reload it reopens the last item, paused, at the same position.
- **Media keys / lock-screen controls** via the Media Session API.
- **Removing** an item can be undone for 6 s. "restore presets" in the library re-adds any preset you removed.
- **Export/import** of the YouTube part of the library as JSON.
- **Installable PWA** with an offline app shell.

### Discover (curated feed)

The compass button (or **D**) opens Discover. It lists new long mixes from hand-picked calm channels, grouped by station: focus, macroblank, vapor, minecraft, calm, classical and house. Tap a mix to play it (it's added to your library under its station), or press **+** to keep it for later.

There's no search and no API key. A GitHub Action (`.github/workflows/feed.yml`) runs daily at 05:17 UTC. It reads each channel's public YouTube RSS feed and checks lengths on the channel's Videos tab. It keeps only videos of 20 minutes or longer and skips Shorts, live streams and titles with words from the mute list (phonk, nightcore, sped up, remix, 24/7…), then commits `feed.json`, which redeploys the site. To change the channels, edit `feed/sources.json` and push: the feed rebuilds right away. You can also run it by hand from the repo's Actions tab ("Discover feed" → Run workflow).

### Phones: what to expect

- Phones can't reach your laptop's `localhost`, so use the GitHub Pages URL. It's https on a real hostname, which YouTube embeds and "Add to Home Screen" both need.
- **iPhone (Safari):** YouTube audio stops when the screen locks or you switch apps. That's an iOS limit on embedded YouTube and can't be worked around. Turn on **screen on** in settings. Your own audio files do keep playing in the background. iOS ignores page volume (use the hardware buttons), so the volume slider is hidden there, and there is no fullscreen button (use Add to Home Screen instead).
- **Android (Chrome, Z Fold):** background play works, as on Mixflow. lull uses the regular youtube.com player on every device, because Android pauses the private youtube-nocookie player when the app goes to the background. `?yt=nocookie` switches back to the private player for that visit. With the video background off, the player sits in an invisible 0×0 box, so Chrome treats it as audio. A silent loop keeps lull's lock-screen controls in charge. If YouTube pauses right after you leave the app, lull tells it to play again. A pause you make yourself is never undone. Your own audio files always play in the background.

### Keys

| Key | Action |
|---|---|
| Space / K | play / pause |
| N / P | next / previous |
| ← / → | seek ±10 s |
| ↑ / ↓ | volume |
| A | add music |
| D | discover new mixes |
| L | library |
| O | settings |
| S | shuffle |
| B | brown noise |
| T | cycle focus timer |
| V | YouTube video backdrop |
| F | fullscreen |
| Z | focus view now (or tap the cover) |
| Esc | close panels |

## Where the data lives

| What | Where |
|---|---|
| Library list, prefs, resume point | `localStorage` |
| Local audio files | IndexedDB, copied into the browser profile. They are not uploaded anywhere. |
| YouTube audio/video | streamed from YouTube via the `youtube.com` embed (`?yt=nocookie` for the private one) |

Clearing site data wipes the local files from the app, so keep your originals. Export only covers YouTube items, because the local blobs would be huge.

## How Mixflow does it (for reference)

Inspected 2026-12-13 from its public JS bundle:

- React + Vite SPA (Tailwind and Radix), with **Convex** as backend/DB and Convex Auth for accounts and admin.
- **Every mix is a YouTube video.** The app stores only the video ID (`sourceId`) plus title, thumbnail and tags. Playback goes through the **YouTube IFrame Player API** with `controls:0`, so you get YouTube audio inside their own UI. An admin "Bulk Upload YouTube Mixes" form takes comma-separated YouTube links.
- It loops a generated silent WAV in an `<audio>` element to claim the browser's Media Session, which gives it lock-screen and media-key controls.
- It hosts no audio itself, so licensing sits with YouTube and the uploaders. Showing YouTube content with the player hidden or shrunk to audio-only is against YouTube's API developer policies. Fine for personal use, but it would be a problem in a public product.

## Roadmap ideas

1. **Self-hosted library:** a Navidrome (Subsonic API) source, so the player streams from your own server/NAS, even over Tailscale/WireGuard.
2. **Folder sync:** File System Access API to point at a music folder instead of copying files into IndexedDB (Chromium only).
3. **Desktop wrapper:** Tauri, if you want a native app later.
