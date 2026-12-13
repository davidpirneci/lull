// Builds feed.json for lull's Discover view: recent long-form uploads from the trusted channels
// in feed/sources.json. Uses YouTube's public RSS feeds plus the channel Videos tab for lengths (no API key).
// Run: node scripts/build-feed.mjs   (Node 20+, no dependencies)
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const HEADERS = {
  'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'accept-language': 'en-US,en;q=0.9',
  cookie: 'CONSENT=YES+1; SOCS=CAI',
};

const decode = (s) => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');

export function parseFeed(xml) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
    const tag = (t) => { const m = e.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? decode(m[1].trim()) : ''; };
    const link = (e.match(/<link rel="alternate" href="([^"]+)"/) || [])[1] || '';
    return { id: tag('yt:videoId'), title: tag('title'), channel: tag('name'), published: tag('published'), link, desc: tag('media:description') };
  }).filter((x) => /^[\w-]{11}$/.test(x.id));
}

// Latest chapter timestamp in a description, in minutes (a lower bound on the length).
export function lastTimestampMinutes(desc) {
  let max = -1;
  for (const m of desc.matchAll(/(?:^|[\s(\[])(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?=$|[\s)\]\-–—|])/gm)) {
    const mins = (+(m[1] || 0)) * 60 + +m[2] + +m[3] / 60;
    if (mins > max) max = mins;
  }
  return max < 0 ? null : max;
}

export function muted(title, words) {
  const t = title.toLowerCase();
  return words.some((w) => new RegExp(`(^|[^a-z0-9])${w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(t));
}

// Lengths of a channel's recent regular videos, from the channel's "Videos" tab (YouTube's internal browse
// endpoint, the same call the website makes). Shorts and live streams aren't on that tab, so an RSS entry that's
// missing from it is one of those. Returns Map(videoId -> {mins, live}) or null if YouTube didn't answer.
export function parseChannelVideos(json) {
  const out = new Map();
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (o.lockupViewModel && o.lockupViewModel.contentId) {
      const lv = o.lockupViewModel;
      const texts = [], styles = [];
      const grab = (x) => { if (!x || typeof x !== 'object') return; if (x.thumbnailBadgeViewModel) { texts.push(x.thumbnailBadgeViewModel.text || ''); styles.push(x.thumbnailBadgeViewModel.badgeStyle || ''); } for (const k in x) grab(x[k]); };
      grab(lv.contentImage);
      out.set(lv.contentId, toInfo(texts.find((t) => /^\d+(:\d{2}){1,2}$/.test(t)), texts.some((t) => /^live$/i.test(t)) || styles.some((st) => /LIVE/.test(st))));
      return;
    }
    if (o.videoRenderer && o.videoRenderer.videoId) {
      const v = o.videoRenderer;
      const live = (v.badges || []).some((b) => /live/i.test(b.metadataBadgeRenderer?.label || '')) || !v.lengthText;
      out.set(v.videoId, toInfo(v.lengthText?.simpleText, live));
      return;
    }
    for (const k in o) walk(o[k]);
  };
  walk(json);
  return out;
}
function toInfo(len, live) {
  if (!len) return { mins: null, live: true };
  const parts = len.split(':').map(Number);
  const secs = parts.reduce((a, n) => a * 60 + n, 0);
  return { mins: Math.round(secs / 60), live: !!live };
}
async function channelLengths(channelId) {
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/browse?prettyPrint=false', {
      method: 'POST',
      headers: { ...HEADERS, 'content-type': 'application/json' },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB', clientVersion: '2.20250101.00.00', hl: 'en', gl: 'US' } },
        browseId: channelId,
        params: 'EgZ2aWRlb3PyBgQKAjoA',   // the channel's "Videos" tab
      }),
    });
    if (!res.ok) return null;
    const map = parseChannelVideos(await res.json());
    return map.size ? map : null;
  } catch { return null; }
}

// Length, embeddability and live status from the watch page. Returns null if YouTube didn't answer usefully.
async function videoInfo(id) {
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${id}&hl=en`, { headers: HEADERS });
    if (!res.ok) return null;
    const h = await res.text();
    const len = h.match(/"lengthSeconds":"(\d+)"/);
    if (!len) return null;
    return {
      mins: Math.round(+len[1] / 60),
      embeddable: !/"playableInEmbed":false/.test(h),
      live: /"isLive":true/.test(h) || /"isLiveContent":true/.test(h) && +len[1] === 0,
    };
  } catch { return null; }
}

async function feedFor(channelId) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, { headers: HEADERS });
      if (res.ok) return parseFeed(await res.text());
    } catch {}
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  return null;
}

export async function build(src, prev, { getFeed = feedFor, getLengths = channelLengths, getInfo = videoInfo, log = console.log } = {}) {
  const checked = prev.checked || {};          // id -> {mins, ok}: verdicts kept so each video is inspected once
  const prevById = new Map((prev.items || []).map((i) => [i.id, i]));
  const items = [], nextChecked = {};
  for (const [station, channels] of Object.entries(src.stations)) {
    for (const ch of channels) {
      const entries = await getFeed(ch.id);
      if (!entries) {                           // feed down today: keep what we had for this channel
        log(`! ${ch.name}: feed unavailable, keeping previous items`);
        for (const it of prevById.values()) if (it.channelId === ch.id) { items.push(it); if (checked[it.id]) nextChecked[it.id] = checked[it.id]; }
        continue;
      }
      let kept = 0, lengths, how = { tab: 0, watch: 0, guess: 0 };
      for (const e of entries) {
        if (kept >= src.perChannel) break;
        if (e.link.includes('/shorts/') || muted(e.title, src.mute)) continue;
        let v = checked[e.id];
        if (!v) {
          if (lengths === undefined) lengths = await getLengths(ch.id);   // one call per channel, only when needed
          if (lengths) {
            const info = lengths.get(e.id);         // missing from the Videos tab: a Short, a live stream or a premiere
            v = { mins: info ? info.mins : null, ok: !!info && !info.live && info.mins >= src.minMinutes };
            how.tab++;
          }
        }
        if (!v) {
          const info = await getInfo(e.id);
          if (info) how.watch++; else how.guess++;
          if (info) v = { mins: info.mins, ok: info.embeddable && !info.live && info.mins >= src.minMinutes };
          else {                                // watch page blocked: judge by chapter timestamps, re-check next run
            // The last chapter starts before the end, so it's only a lower bound; a lone 0:00 says nothing.
            const ts = lastTimestampMinutes(e.desc);
            if (ts != null && ts >= 1 && ts < src.minMinutes - 5) continue;
            items.push({ id: e.id, title: e.title, channel: ch.name || e.channel, channelId: ch.id, station, published: e.published, mins: null, unverified: true });
            kept++;
            continue;
          }
        }
        nextChecked[e.id] = v;
        if (!v.ok) continue;
        items.push({ id: e.id, title: e.title, channel: ch.name || e.channel, channelId: ch.id, station, published: e.published, mins: v.mins });
        kept++;
      }
      log(`${ch.name}: ${kept} kept of ${entries.length} (checked via videos tab ${how.tab}, watch page ${how.watch}, timestamps ${how.guess})`);
    }
  }
  const seen = new Set();
  const out = items
    .filter((i) => !seen.has(i.id) && seen.add(i.id))
    .sort((a, b) => (b.published || '').localeCompare(a.published || ''))
    .slice(0, src.maxItems);
  return { updated: new Date().toISOString(), items: out, checked: nextChecked };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const src = JSON.parse(await readFile('feed/sources.json', 'utf8'));
  let prev = {};
  try { prev = JSON.parse(await readFile('feed.json', 'utf8')); } catch {}
  const feed = await build(src, prev);
  // Don't commit a churned timestamp when nothing changed.
  const same = JSON.stringify(prev.items) === JSON.stringify(feed.items);
  if (same && prev.updated) feed.updated = prev.updated;
  await writeFile('feed.json', JSON.stringify(feed, null, 1) + '\n');
  console.log(`feed.json: ${feed.items.length} items${same ? ' (unchanged)' : ''}`);
}
