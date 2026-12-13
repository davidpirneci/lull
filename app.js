/* lull: a distraction-free player for music you choose.
 * No backend, no analytics. Library metadata lives in localStorage,
 * local audio files live in IndexedDB, YouTube items stream through the
 * youtube.com embed (nocookie with ?yt=nocookie).
 */
(() => {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const LS_LIB = 'lull.library.v1';
  const LS_PREFS = 'lull.prefs.v1';
  const LS_RESUME = 'lull.resume.v1';
  const LS_SEEDED = 'lull.presets.seeded';

  // Built-in stations. Every video was checked to play in an embed on 2026-12-13.
  // Bump PRESETS_VERSION when adding entries so existing installs pick up the new ones.
  const PRESETS_VERSION = 5;
  const PRESETS = {   // [videoId, title, channel]
    focus: [
      ['wsFWVrV3rK4', 'music that will actually let you focus', 'Lucid State'],
      ['Jyrw-DRYmWM', 'music to achieve hyper focus (I)', 'Lucid State'],
      ['shP65-Uf5Pg', 'music to achieve hyper focus (II)', 'Lucid State'],
      ['Wx1PvJww2L0', 'music to achieve hyper focus (III)', 'Lucid State'],
      ['2knziVk7l4Y', 'music to focus for hours (I)', 'Lucid State'],
      ['VJYLItzwMD0', 'music to focus for hours (II)', 'Lucid State'],
      ['aCj5oBxHj8U', 'deep ambient for uninterrupted focus (I)', 'Lucid State'],
      ['PFoQwGCssCI', 'deep ambient for uninterrupted focus (II)', 'Lucid State'],
      ['Kz32WUtf-Pk', 'forgotten thoughts returning slowly', 'Focus State'],
      ['8hyG37toMSc', 'neural concentration for deep work', 'Focus State'],
      ['yeb-IGR4G5M', 'ambient focus beats for flow state', 'Deep Citadel'],
      ['akUMGyA86wE', 'ALONE: Winter Mission Outpost', 'Ambient Outpost'],
      ['29S2rWCH1SU', 'ALONE: Winter Mission Outpost 2', 'Ambient Outpost'],
      ['remlyKNcRog', 'MUSIC FOR AUTOCAD: ambient electronica + IDM', 'arcologies'],
      ['6nGITYREWF4', 'VAPOR DRIVE: atmospheric DnB & jungle', 'arcologies'],
      ['A-i4_8YEBW8', 'PARTICLE SHIFT: atmospheric DnB & jungle', 'arcologies'],
    ],
    macroblank: [
      ['s-1e7IxV7Hc', '能界蘭極境', 'Macroblank'],
      ['nFg6KwKAg-U', 'エコーチャンバーパーティー', 'Macroblank'],
      ['O2jw0URenYw', 'SOLSTICE', 'Macroblank'],
      ['du-fSKOuSn0', 'HOSTILE', 'Macroblank'],
      ['rne9Ftvty_8', 'ファイナルロデオ', 'Macroblank'],
      ['0o4pbhF2WYY', '記憶ONLINE', 'Macroblank'],
      ['X89egMncxew', 'The Era of Information (with slowerpace 音楽)', 'Macroblank'],
      ['7iqtEcqDwPc', 'Void Television Mix', 'Macroblank'],
    ],
    vapor: [
      ['9unfRDODtks', 'Yes Da Da Da', 'Windows96'],
      ['fjiQX74gqpk', 'Dated New Aesthetic', 'Windows96'],
      ['eyFfubvho4M', 'How To See Through Walls', 'Windows96'],
      ['cqHffZQ0x6o', 'near death experience', 'ROMBREAKER'],
      ['8UJjMro2CRw', 'ボールブレイカー', 'ROMBREAKER'],
      ['cvcCKPBvbto', 'Rest, Heal', 'ROMBREAKER'],
      ['_HY9wyLjRDE', 'POV: you found this cool mixtape at end of the world', 'Yaman Ege Music'],
    ],
    minecraft: [
      ['h8UpC5JbMU0', 'relax, everything will be okay…', 'BeforePhantoms'],
      ['rFRpnSxTWR0', '1 hour of minecraft music for studying', 'BeforePhantoms'],
      ['vCTRNKPJr40', 'minecraft music for studying (C418 & Lena Raine)', 'BeforePhantoms'],
      ['yJ6Lbsmb1lY', 'no more thinking tonight… (w/ soft rain)', 'Drift Away Ambience'],
      ['txvYcUGUzaQ', 'winter cabin with C418 music, 8 hours', 'CozyCraft'],
      ['CijACOd7jQk', 'just relax, everything can wait…', 'CozyCraft'],
      ['sm4oFBWCSp0', 'relaxing minecraft music to study to', 'BeforePhantoms'],
    ],
    calm: [
      ['oPVte6aMprI', 'Deep Focus: music for studying and work', 'Quiet Quest'],
      ['4GnVDPD01as', '4 hours of ambient study music', 'Quiet Quest'],
      ['6X_OEUFV0v4', 'Find Your Focus: soft piano session', 'Giuseppe Centonze'],
      ['4ENuzv-Xe0Q', 'Quiet Outpost: meditative ambient beneath the stars', 'Astral Ambience'],
      ['wBgVMR8ATHU', 'Deep Work Music: still', 'MERSO'],
      ['J-BKM2ig744', 'Deep Chillout: focus and stress relief', 'Chill Music Lab'],
      ['xekuxRBoLaI', 'i will always be your friend', 'nobody'],
      ['mlNe5enIjkk', 'turn off your brain', 'nobody'],
      ['SfpW6h1Mqlk', 'everything will pass', 'nobody'],
      ['Z5m1KasqYq0', "Don't worry, everything will be okay.", 'Timeless Hour'],
      ['Yf_j8X5VINg', 'fall espresso', 'Timeless Hour'],
      ['b0NgPyziCQQ', 'No rush, summer is over', 'Timeless Hour'],
    ],
    classical: [
      ['38LMlhYiQzc', '4 hours of classical music for studying', 'HALIDONMUSIC'],
      ['mIYzp5rcTvU', 'classical music for reading: Mozart, Chopin, Debussy', 'HALIDONMUSIC'],
      ['IQWOQYxPliY', 'Classical Focus: music for concentration', 'HALIDONMUSIC'],
      ['VmImA0YKsJg', 'Bach: classical music for brain power', 'HALIDONMUSIC'],
      ['IVpuTD-2SEo', 'Chopin: Complete Nocturnes (Luke Faulkner)', 'HALIDONMUSIC'],
      ['IGM1T0t7qts', 'Debussy: piano solo', 'HALIDONMUSIC'],
      ['5pyhBJzuixM', 'Satie: Gymnopédies & Gnossiennes', 'Brilliant Classics'],
      ['IV8LO-T66ys', 'Soft Piano: calm classical pieces', 'Essential Classics'],
      ['LwTv8S5co5Q', 'Classical Focus: music for studying', 'Essential Classics'],
      ['65J3eJH_yMY', 'The Library of Everything: classical for deep work', 'Study Sanctuary'],
    ],
    house: [
      ['VRLFN6Hvps8', 'winter morning deep house mix', 'gesus8'],
      ['-XWggjG9BKE', 'morning routine house mix pt.4', 'gesus8'],
      ['zzHeZF8lY7E', 'authentic deep house mix (no AI)', 'gesus8'],
      ['NZJV6pwjYhQ', 'sunset lo-fi house mix', 'vascoprod'],
      ['5N2K1LLfDak', 'jazz deep house mix', 'vascoprod'],
      ['7zqISD2Vh24', 'sunset deep house mix pt.3', 'vascoprod'],
      ['mFZ7Rcx80X4', 'niche deep house + 90s commercials', 'Denz1000'],
      ['DDAhTJq4u8M', 'lofi house for gettin your morning right', 'Denz1000'],
      ['Me5qY1so8S8', 'night drive deep house mix', 'deep circuit'],
      ['2yZwUlCIbe4', 'chill deep house mix', 'deep circuit'],
    ],
  };
  const PRESET_ORDER = Object.keys(PRESETS);

  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="2.5" height="14" rx="1"/><path d="M20 5.8v12.4a1 1 0 0 1-1.5.86L8.6 12.86a1 1 0 0 1 0-1.72l9.9-6.2A1 1 0 0 1 20 5.8z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><rect x="17.5" y="5" width="2.5" height="14" rx="1"/><path d="M4 5.8v12.4a1 1 0 0 0 1.5.86l9.9-6.2a1 1 0 0 0 0-1.72l-9.9-6.2A1 1 0 0 0 4 5.8z"/></svg>',
  };

  /* ---------------- Storage ---------------- */

  const store = {
    load(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
    },
    save(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
  };

  const idb = (() => {
    let dbp;
    const open = () => dbp ??= new Promise((res, rej) => {
      const req = indexedDB.open('lull', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('files');
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
    const tx = async (mode, fn) => {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction('files', mode);
        const r = fn(t.objectStore('files'));
        t.oncomplete = () => res(r && r.result);
        t.onerror = () => rej(t.error);
      });
    };
    return {
      put: (k, blob) => tx('readwrite', (s) => s.put(blob, k)),
      get: (k) => tx('readonly', (s) => s.get(k)),
      del: (k) => tx('readwrite', (s) => s.delete(k)),
      keys: () => tx('readonly', (s) => s.getAllKeys()),
    };
  })();

  /* ---------------- State ---------------- */

  const state = {
    library: store.load(LS_LIB, []),          // [{id, title, source, ref, tag, addedAt}]
    prefs: Object.assign({ vol: 80, noiseVol: 35, shuffle: true, video: false, filter: 'focus', awake: false }, store.load(LS_PREFS, {})),
    currentId: null,
    playing: false,
    engine: null,                              // 'local' | 'youtube'
    history: [],                               // ids played in this session, for "previous" in shuffle
    wantPlaying: false,                        // user intent; only auto-advance when true
    failures: 0,                               // consecutive items that failed to play
    skipTimer: null,
  };

  const pressed = (btn, on) => { btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on)); };
  const saveLib = () => store.save(LS_LIB, state.library);
  const savePrefs = () => store.save(LS_PREFS, state.prefs);
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const byId = (id) => state.library.find((x) => x.id === id);
  const queue = () => state.prefs.filter === 'all'
    ? state.library
    : state.library.filter((x) => x.tag === state.prefs.filter);

  /* ---------------- Engines ---------------- */

  // Local files via <audio>
  const audio = $('#audio');
  let objectUrl = null;
  const localEngine = {
    async load(item, autoplay, startAt = 0) {
      const blob = await idb.get(item.ref);
      if (!blob) throw new Error('File missing from this browser. Re-add it.');
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(blob);
      audio.src = objectUrl;
      if (startAt) audio.addEventListener('loadedmetadata', () => { audio.currentTime = startAt; }, { once: true });
      if (autoplay) await audio.play();
    },
    play: () => audio.play(),
    pause: () => audio.pause(),
    stop: () => { audio.pause(); audio.removeAttribute('src'); audio.load(); },
    seek: (s) => { audio.currentTime = s; },
    time: () => audio.currentTime || 0,
    duration: () => (isFinite(audio.duration) ? audio.duration : 0),
    setVolume: (v) => { audio.volume = v / 100; },
  };
  audio.addEventListener('playing', () => { state.failures = 0; setPlaying(true); });
  audio.addEventListener('pause', () => setPlaying(false));
  audio.addEventListener('ended', () => { if (state.wantPlaying) next(); });
  audio.addEventListener('error', () => { if (audio.getAttribute('src')) onPlaybackFailure("This file couldn't be decoded."); });

  // YouTube via IFrame Player API (privacy-enhanced host)
  let ytPlayer = null;
  let ytPlayerReady = null;
  const ytOk = (m) => !!(ytPlayer && typeof ytPlayer[m] === 'function');
  let ytReady = null;
  const loadYtApi = () => ytReady ??= new Promise((resolve) => {
    window.onYouTubeIframeAPIReady = resolve;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  });
  // Player host: youtube.com everywhere (David's choice). Android pauses the private youtube-nocookie player
  // in the background, while youtube.com keeps going (tested on a Galaxy Z Fold 7). ?yt=nocookie switches back.
  const YT_COM = new URLSearchParams(location.search).get('yt') !== 'nocookie';
  const ytEngine = {
    async load(item, autoplay, startAt = 0) {
      await loadYtApi();
      if (!ytPlayer) {
        // The player object exists before it is ready; anything else that loads meanwhile waits on ytPlayerReady.
        ytPlayerReady = new Promise((resolve) => {
          ytPlayer = new YT.Player('yt', {
            host: YT_COM ? 'https://www.youtube.com' : 'https://www.youtube-nocookie.com',
            videoId: item.ref,
            playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, rel: 0, playsinline: 1, start: Math.floor(startAt), origin: location.origin, enablejsapi: 1, cc_load_policy: 0 },
            events: {
              onReady: resolve,
              onStateChange: (e) => {
                if (e.data === YT.PlayerState.PLAYING) {
                  state.wantPlaying = true; state.failures = 0; bgHeld = false; setPlaying(true); maybeFixTitle();
                  hideYouTubeExtras();
                }
                else if (e.data === YT.PlayerState.PAUSED) {
                  if (bgResume()) return;
                  state.wantPlaying = false;            // paused outside lull (headphones out, another app took audio)
                  setPlaying(false);
                }
                else if (e.data === YT.PlayerState.ENDED) { setPlaying(false); if (state.wantPlaying) next(); }
              },
              onError: (e) => (onIpHost && (e.data === 150 || e.data === 153)) ? (state.wantPlaying = false, setPlaying(false), suggestLocalhost()) : onPlaybackFailure(`YouTube refused to play this (error ${e.data}: ${({ 2: 'bad video ID', 5: 'HTML5 player error', 100: 'video removed or private', 101: 'owner disabled embedding', 150: 'owner disabled embedding', 153: 'missing referrer, open lull via http://localhost' })[e.data] || 'unavailable or blocked'}).`),
            },
          });
        });
        await ytPlayerReady;
        ytPlayer.setVolume(state.prefs.vol);
        if (autoplay) ytPlayer.playVideo();
        return;
      }
      await ytPlayerReady;
      const opts = { videoId: item.ref, startSeconds: Math.floor(startAt) };
      autoplay ? ytPlayer.loadVideoById(opts) : ytPlayer.cueVideoById(opts);
    },
    play: () => ytOk('playVideo') && ytPlayer.playVideo(),
    pause: () => ytOk('pauseVideo') && ytPlayer.pauseVideo(),
    stop: () => ytOk('stopVideo') && ytPlayer.stopVideo(),
    seek: (s) => ytOk('seekTo') && ytPlayer.seekTo(s, true),
    time: () => (ytPlayer && ytPlayer.getCurrentTime ? ytPlayer.getCurrentTime() : 0),
    duration: () => (ytPlayer && ytPlayer.getDuration ? ytPlayer.getDuration() : 0),
    setVolume: (v) => ytPlayer && ytPlayer.setVolume && ytPlayer.setVolume(v),
  };

  const engines = { local: localEngine, youtube: ytEngine };
  const eng = () => engines[state.engine];

  // YouTube flashes its title/channel overlay for a few seconds whenever playback (re)starts, and may turn on
  // captions from your account settings. Keep the video hidden (artwork shows instead) during that window,
  // and unload the captions module.
  let warmT;
  function hideYouTubeExtras() {
    try { ytPlayer.unloadModule('captions'); ytPlayer.unloadModule('cc'); } catch {}
    document.body.classList.add('video-warming');
    clearTimeout(warmT);
    warmT = setTimeout(() => document.body.classList.remove('video-warming'), 4500);
  }

  // Replace placeholder titles with the real video title once YouTube knows it.
  function maybeFixTitle() {
    const item = byId(state.currentId);
    if (!item || item.source !== 'youtube') return;
    const data = ytPlayer.getVideoData ? ytPlayer.getVideoData() : {};
    if (!item.author && data.author) { item.author = data.author; saveLib(); renderSub(); }
    if (!item.autoTitle) return;
    const t = ytPlayer.getVideoData && ytPlayer.getVideoData().title;
    if (t) { item.title = t; delete item.autoTitle; saveLib(); renderNow(); renderLibrary(); updateMediaSession(); }
  }

  /* ---------------- Playback control ---------------- */

  async function playItem(id, { autoplay = true, startAt = 0, pushHistory = true } = {}) {
    const item = byId(id);
    if (!item) return;
    clearTimeout(state.skipTimer);
    state.wantPlaying = autoplay;
    state.failedId = null;
    if (document.hidden) { bgGraceUntil = Date.now() + 8000; bgRetries = 0; } // YouTube may pause a track loaded in the background
    if (state.engine && state.engine !== item.source) eng().stop();
    if (pushHistory && state.currentId && state.currentId !== id) state.history.push(state.currentId);
    state.currentId = id;
    state.engine = item.source;
    document.body.classList.toggle('yt-active', item.source === 'youtube');
    syncKeepAlive();                            // start it inside the user's tap, while play is still allowed
    renderNow();
    renderLibrary();
    updateMediaSession();
    try {
      await eng().load(item, autoplay, startAt);
      eng().setVolume(state.prefs.vol);
    } catch (err) {
      if (err && err.name === 'NotAllowedError') { state.wantPlaying = false; setPlaying(false); return; } // autoplay blocked
      if (err && err.name === 'AbortError') return; // superseded by a newer load
      onPlaybackFailure(err && err.name === 'NotSupportedError' ? "This file couldn't be played." : (err.message || String(err)));
    }
  }

  function toggle() {
    if (state.skipTimer) {                      // a skip is pending after an error: the user's press cancels it
      clearTimeout(state.skipTimer); state.skipTimer = null;
      state.wantPlaying = false; state.failures = 0;
      if (eng()) eng().pause();
      setPlaying(false);
      toast('Stopped.');
      return;
    }
    if (!state.currentId) {
      const q = queue();
      if (!q.length) { openModal('add'); return; }
      const first = state.prefs.shuffle ? q[Math.floor(Math.random() * q.length)] : q[0];
      playItem(first.id);
      return;
    }
    if (state.playing || state.wantPlaying) { state.wantPlaying = false; eng().pause(); setPlaying(false); }
    else {
      state.wantPlaying = true; state.failures = 0; state.failedId = null;
      syncKeepAlive();
      Promise.resolve(eng().play()).catch((err) => {
        if (err && err.name === 'NotAllowedError') { state.wantPlaying = false; return; }
        onPlaybackFailure("This file couldn't be played.");
      });
    }
  }

  // One item failed. Skip to the next one, but give up after a full pass of failures,
  // and never auto-advance when the user has paused.
  function onPlaybackFailure(msg) {
    if (state.failedId === state.currentId) return;   // one failure per item (play() rejection + error event)
    state.failedId = state.currentId;
    clearTimeout(state.skipTimer); state.skipTimer = null;
    state.failures++;
    const q = queue();
    if (!state.wantPlaying) { setPlaying(false); toast(msg); return; }
    if (state.failures >= q.length) {
      state.wantPlaying = false; state.failures = 0;
      if (eng()) eng().pause();
      setPlaying(false);
      toast(q.length > 1 ? 'Nothing in this queue could play.' : msg);
      return;
    }
    toast(msg + ' Skipping…');
    state.skipTimer = setTimeout(() => { state.skipTimer = null; if (state.wantPlaying) next(); }, 1500);
  }

  function next() {
    const q = queue();
    if (!q.length) return;
    let target;
    if (state.prefs.shuffle && q.length > 1) {
      do { target = q[Math.floor(Math.random() * q.length)]; } while (target.id === state.currentId);
    } else {
      const i = q.findIndex((x) => x.id === state.currentId);
      target = q[(i + 1) % q.length];
    }
    playItem(target.id, { autoplay: true });
  }

  function prev() {
    if (eng() && eng().time() > 5) { eng().seek(0); return; }
    if (state.prefs.shuffle && state.history.length) {
      playItem(state.history.pop(), { pushHistory: false });
      return;
    }
    const q = queue();
    if (!q.length) return;
    const i = q.findIndex((x) => x.id === state.currentId);
    playItem(q[(i - 1 + q.length) % q.length].id);
  }

  function setPlaying(p) {
    state.playing = p;
    $('#btn-play').innerHTML = p ? ICON.pause : ICON.play;
    $('#btn-play').setAttribute('aria-label', p ? 'Pause' : 'Play');
    document.body.classList.toggle('playing', p);
    if (TIMER_STEPS[timer.step]) renderTimer();
    if (typeof applyWakeLock === 'function') applyWakeLock();
    if (!p) saveResume();
    if (p) { if (typeof wake === 'function' && !document.body.classList.contains('idle')) wake(); }
    else document.body.classList.remove('idle', 'deep');
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = p ? 'playing' : 'paused';
    syncKeepAlive();
  }

  function setVolume(v) {
    state.prefs.vol = v;
    savePrefs();
    if (eng()) eng().setVolume(v);
  }

  /* ---------------- Progress & resume ---------------- */

  const fmt = (s) => {
    s = Math.max(0, Math.floor(s || 0));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(sec).padStart(2, '0')}`;
  };

  let lastResumeSave = 0;
  function saveResume() {
    if (state.currentId && eng()) store.save(LS_RESUME, { id: state.currentId, t: eng().time() });
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveResume(); });
  window.addEventListener('pagehide', saveResume);
  function tick() {
    if (eng()) {
      const t = eng().time(), d = eng().duration();
      $('#t-cur').textContent = fmt(t);
      $('#t-dur').textContent = fmt(d);
      if (!seeking) $('#progress-fill').style.width = d ? `${(t / d) * 100}%` : '0';
      $('#progress').setAttribute('aria-valuenow', d ? String(Math.round((t / d) * 100)) : '0');
      if (state.playing && Date.now() - lastResumeSave > 5000) {
        lastResumeSave = Date.now();
        saveResume();
        if ('mediaSession' in navigator && d && navigator.mediaSession.setPositionState) {
          try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(t, d), playbackRate: 1 }); } catch {}
        }
      }
    }
    requestAnimationFrame(tick);
  }

  // Tap or drag to seek (mouse, touch and pen).
  const progress = $('#progress');
  let seeking = false;
  const seekFromEvent = (e) => {
    if (!eng()) return;
    const r = progress.getBoundingClientRect();
    const d = eng().duration();
    const frac = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    $('#progress-fill').style.width = `${frac * 100}%`;
    if (d) eng().seek(frac * d);
  };
  progress.addEventListener('pointerdown', (e) => { seeking = true; progress.setPointerCapture(e.pointerId); seekFromEvent(e); });
  progress.addEventListener('pointermove', (e) => { if (seeking) seekFromEvent(e); });
  progress.addEventListener('pointerup', () => { seeking = false; });
  progress.addEventListener('pointercancel', () => { seeking = false; });

  /* ---------------- Media Session (media keys, lock screen) ---------------- */

  function updateMediaSession() {
    if (!('mediaSession' in navigator)) return;
    const item = byId(state.currentId);
    if (!item) return;
    const artwork = item.source === 'youtube'
      ? [{ src: `https://i.ytimg.com/vi/${item.ref}/hqdefault.jpg`, sizes: '480x360', type: 'image/jpeg' }]
      : [];
    navigator.mediaSession.metadata = new MediaMetadata({ title: item.title, artist: item.author || item.tag || 'lull', album: item.tag || '', artwork });
  }
  if ('mediaSession' in navigator) {
    const ms = navigator.mediaSession;
    ms.setActionHandler('play', () => { if (!state.playing) toggle(); });
    ms.setActionHandler('pause', () => { if (state.playing || state.wantPlaying) toggle(); });
    ms.setActionHandler('nexttrack', () => next());
    ms.setActionHandler('previoustrack', () => prev());
    try { ms.setActionHandler('seekto', (d) => eng() && eng().seek(d.seekTime)); } catch {}
  }

  /* ---------------- Background playback (Android) ---------------- */
  // YouTube's player pauses itself when the page goes to the background (it reserves background play
  // for Premium). The player lives in a cross-origin iframe, so we can't hide the page's visibility from it.
  // What we can do: (1) on Android, loop a silent clip in our own page while YouTube should be playing, so
  // lull owns the media notification and lock-screen pause goes through toggle() (clearing wantPlaying);
  // (2) when YouTube pauses on its own right after the page is hidden, or right after a new track loads in
  // the background, ask it to play again. A pause the user makes is never undone.
  var isAndroid = /Android/i.test(navigator.userAgent);
  // var, not let/const: setPlaying() and playItem() can run before this block does
  var bgGraceUntil = 0, bgRetries = 0;
  var keepAlive = isAndroid ? (() => {
    // 1 s of 8 kHz 8-bit mono silence as a WAV blob (no network, no file to cache)
    const n = 8000, buf = new Uint8Array(44 + n), dv = new DataView(buf.buffer);
    const str = (o, t) => [...t].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); dv.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
    str(36, 'data'); dv.setUint32(40, n, true); buf.fill(128, 44);
    const a = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
    a.loop = true; a.preload = 'auto';
    return a;
  })() : null;
  function syncKeepAlive() {
    if (!keepAlive) return;
    const item = byId(state.currentId);
    const want = state.wantPlaying && item && item.source === 'youtube';
    if (want && keepAlive.paused) keepAlive.play().then(updateMediaSession).catch(() => {});
    else if (!want && !keepAlive.paused) keepAlive.pause();
  }
  // Called when YouTube reports PAUSED. Returns true if we treated it as YouTube's own background pause.
  function bgResume() {
    if (!document.hidden || !state.wantPlaying || Date.now() > bgGraceUntil) return false;
    bgHeld = true;
    if (bgRetries < 4) {
      bgRetries++;
      setTimeout(() => { if (state.wantPlaying && eng()) eng().play(); }, 250 * bgRetries);
    } else setPlaying(false);                   // YouTube won; resume when lull is back in front
    return true;
  }
  // With the video off, the player is always tucked away; with it on, only while lull is in the background.
  function syncAudioOnly() { document.body.classList.toggle('audio-only', !state.prefs.video || (isAndroid && document.hidden)); }
  var bgHeld = false;                           // YouTube paused itself in the background and we're holding playback
  document.addEventListener('visibilitychange', () => {
    syncAudioOnly();
    if (document.hidden) { bgGraceUntil = Date.now() + 6000; bgRetries = 0; return; }
    // Back in front: if YouTube's background pause won, pick up where it left off.
    if (bgHeld && state.wantPlaying && eng()) eng().play();
    bgHeld = false;
  });

  /* ---------------- Brown noise layer (Web Audio, generated) ---------------- */

  const noise = { ctx: null, gain: null, src: null, on: false };
  function noiseBuffer(ctx) {
    const len = ctx.sampleRate * 8;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;   // leaky integrator -> brown noise
        d[i] = last * 3.5;
      }
      // crossfade the loop seam
      const fade = ctx.sampleRate * 0.5;
      for (let i = 0; i < fade; i++) {
        const a = i / fade;
        d[i] = d[i] * a + d[len - fade + i] * (1 - a);
      }
    }
    return buf;
  }
  function setNoise(on) {
    noise.on = on;
    pressed($('#btn-noise'), on);
    $('#btn-noise').textContent = on ? 'on' : 'off';
    if (on) {
      if (!noise.ctx) {
        noise.ctx = new AudioContext();
        noise.gain = noise.ctx.createGain();
        noise.gain.gain.value = 0;
        noise.gain.connect(noise.ctx.destination);
        noise.buf = noiseBuffer(noise.ctx);
      }
      noise.ctx.resume();
      noise.src = noise.ctx.createBufferSource();
      noise.src.buffer = noise.buf;
      noise.src.loop = true;
      noise.src.loopStart = 0.5;
      noise.src.connect(noise.gain);
      noise.src.start();
      noise.gain.gain.setTargetAtTime(state.prefs.noiseVol / 100 * 0.6, noise.ctx.currentTime, 0.6);
    } else if (noise.src) {
      const src = noise.src;
      noise.gain.gain.setTargetAtTime(0, noise.ctx.currentTime, 0.3);
      setTimeout(() => src.stop(), 1500);
      noise.src = null;
    }
  }

  /* ---------------- Focus timer ---------------- */

  // The focus timer only counts down while music is actually playing.
  const TIMER_STEPS = [0, 25, 50, 90];
  const timer = { step: 0, leftMs: 0, handle: null, lastTick: 0 };
  function renderTimer() {
    const mins = TIMER_STEPS[timer.step];
    const disp = $('#timer-display');
    document.querySelectorAll('#timer-seg button').forEach((b) => {
      const on = +b.dataset.min === mins;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    disp.hidden = !mins;
    disp.textContent = fmt(timer.leftMs / 1000);
    disp.classList.toggle('waiting', !!mins && !state.playing);
    disp.title = state.playing ? 'Focus time left' : 'Paused: counts down while music plays';
    disp.setAttribute('aria-label', mins ? `Focus time left ${fmt(timer.leftMs / 1000)}` : '');
  }
  function setTimer(mins) {
    timer.step = Math.max(0, TIMER_STEPS.indexOf(mins));
    clearInterval(timer.handle);
    timer.leftMs = mins * 60000;
    timer.lastTick = Date.now();
    if (mins) {
      timer.handle = setInterval(() => {
        const now = Date.now();
        if (state.playing) timer.leftMs -= now - timer.lastTick;
        timer.lastTick = now;
        if (timer.leftMs <= 0) { clearInterval(timer.handle); timer.leftMs = 0; timerDone(); return; }
        renderTimer();
      }, 1000);
      if (!state.playing) toast('Timer starts counting when music plays.');
    }
    renderTimer();
  }
  const cycleTimer = () => setTimer(TIMER_STEPS[(timer.step + 1) % TIMER_STEPS.length]);
  function timerDone() {
    setTimer(0);
    // fade music out over ~8 s, then pause and restore volume
    const start = state.prefs.vol;
    let v = start;
    const fade = setInterval(() => {
      v = Math.max(0, v - start / 16);
      if (eng()) eng().setVolume(v);
      if (v <= 0) {
        clearInterval(fade);
        state.wantPlaying = false;
        if (eng()) { eng().pause(); eng().setVolume(start); }
        if (noise.on) setNoise(false);
        chime();
        toast('Session done. Take a break.');
      }
    }, 500);
  }
  function chime() {
    const ctx = new AudioContext();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t0 = ctx.currentTime + i * 0.25;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.15, t0 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.5);
      o.connect(g).connect(ctx.destination);
      o.start(t0); o.stop(t0 + 2.6);
    });
    setTimeout(() => ctx.close(), 4000);
  }

  /* ---------------- Adding music ---------------- */

  // Returns { id } for a video, { playlist: true } for a playlist-only link, or null.
  function parseYouTubeLink(raw) {
    let s = raw.trim();
    if (/^[\w-]{11}$/.test(s)) return { id: s };
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s) && /^[\w.-]+\.[a-z]{2,}\//i.test(s)) s = 'https://' + s; // "m.youtube.com/watch?v=…"
    let u;
    try { u = new URL(s); } catch { return null; }
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    const valid = (id) => (id && /^[\w-]{11}$/.test(id) ? { id } : null);
    if (host === 'youtu.be') return valid(u.pathname.slice(1, 12));
    if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return null;
    if (u.searchParams.get('v')) return valid(u.searchParams.get('v'));   // watch?v=X&list=Y adds only X
    const m = u.pathname.match(/\/(?:embed|live|shorts|v)\/([\w-]{11})/);
    if (m) return { id: m[1] };
    if (u.searchParams.get('list')) return { playlist: true };
    return null;
  }

  function currentTag() { return $('#add-tag').value.trim().toLowerCase() || 'unsorted'; }

  $('#btn-add-yt').addEventListener('click', () => {
    const box = $('#add-yt');
    const status = $('#add-status');
    const parts = box.value.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);
    if (!parts.length) { status.textContent = 'Paste at least one YouTube link first.'; box.focus(); return; }
    const tag = currentTag();
    let added = 0, dup = 0, playlists = 0;
    const rejected = [];
    for (const p of parts) {
      const r = parseYouTubeLink(p);
      if (!r) { rejected.push(p); continue; }
      if (r.playlist) { playlists++; rejected.push(p); continue; }
      if (state.library.some((x) => x.source === 'youtube' && x.ref === r.id)) { dup++; continue; }
      state.library.push({ id: uid(), title: `YouTube · ${r.id}`, autoTitle: true, source: 'youtube', ref: r.id, tag, addedAt: Date.now() });
      added++;
    }
    if (added) { saveLib(); renderLibrary(); }
    box.value = rejected.join('\n');          // keep what didn't go in, so nothing pasted is lost
    const bits = [`Added ${added}`];
    if (dup) bits.push(`${dup} already in library`);
    if (playlists) bits.push(`${playlists} playlist link${playlists > 1 ? 's' : ''} skipped (playlists aren't supported yet; add individual videos)`);
    const bad = rejected.length - playlists;
    if (bad) bits.push(`${bad} not recognised (left in the box)`);
    status.textContent = bits.join(', ') + '.' + (added ? ' Titles fill in on first play.' : '');
  });

  async function addFiles(files) {
    const tag = currentTag();
    const list = [...files].filter((f) => f.type.startsWith('audio/') || /\.(mp3|flac|ogg|opus|m4a|aac|wav|webm)$/i.test(f.name));
    if (!list.length) { toast('No audio files found.'); return; }
    let done = 0;
    for (const f of list) {
      const key = uid();
      try {
        await idb.put(key, f);
        state.library.push({ id: uid(), title: f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' '), source: 'local', ref: key, tag, addedAt: Date.now() });
        done++;
        $('#add-status').textContent = `Stored ${done}/${list.length}…`;
      } catch (e) {
        toast(`Couldn't store ${f.name}: ${e.message || e}`);
      }
    }
    saveLib();
    renderLibrary();
    $('#add-status').textContent = `Added ${done} file${done === 1 ? '' : 's'} to “${tag}”. They stay in this browser only.`;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  }

  $('#add-files').addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
  // Drag & drop anywhere
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => { e.preventDefault(); if (++dragDepth === 1) { document.body.classList.add('dragging'); openModal('add'); } });
  window.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dragging'); } });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault(); dragDepth = 0; document.body.classList.remove('dragging');
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  });

  // Removal is soft for a few seconds so it can be undone; the stored file is only deleted after that.
  const UNDO_MS = 6000;
  let lastRemoveAt = 0;
  function removeItem(id) {
    if (Date.now() - lastRemoveAt < 400) return;   // a double-click must not take out the next row too
    lastRemoveAt = Date.now();
    const index = state.library.findIndex((x) => x.id === id);
    if (index < 0) return;
    const item = state.library[index];
    if (id === state.currentId) {
      clearTimeout(state.skipTimer); state.wantPlaying = false;
      eng().stop(); state.currentId = null; state.engine = null; setPlaying(false);
      localStorage.removeItem(LS_RESUME);
    }
    state.library.splice(index, 1);
    saveLib();
    renderLibrary();
    const purge = setTimeout(() => { if (item.source === 'local') idb.del(item.ref).catch(() => {}); }, UNDO_MS);
    toast(`Removed “${item.title}”.`, {
      label: 'Undo',
      duration: UNDO_MS,
      run: () => {
        clearTimeout(purge);
        state.library.splice(Math.min(index, state.library.length), 0, item);
        saveLib();
        renderLibrary();
        toast('Restored.');
      },
    });
  }

  // Drop stored files that no library item points at (e.g. the tab closed during an undo window).
  async function collectOrphanFiles() {
    const refs = new Set(state.library.filter((x) => x.source === 'local').map((x) => x.ref));
    const keys = await idb.keys().catch(() => []);
    for (const k of keys || []) if (!refs.has(k)) idb.del(k).catch(() => {});
  }

  /* ---------------- Presets ---------------- */

  // Adds preset mixes that aren't in the library yet. Returns how many were added.
  function addPresets() {
    let n = 0;
    for (const tag of PRESET_ORDER) {
      for (const [ref, title, author] of PRESETS[tag]) {
        const existing = state.library.find((x) => x.source === 'youtube' && x.ref === ref);
        if (existing) {   // refresh names on preset items from older versions
          if (existing.preset) { existing.title = title; existing.author = author; delete existing.autoTitle; }
          continue;
        }
        state.library.push({ id: uid(), title, author, source: 'youtube', ref, tag, preset: true, addedAt: Date.now() });
        n++;
      }
    }
    saveLib();
    return n;
  }
  // First run (or a new preset version): seed once. Presets you remove stay removed until you press "restore presets".
  if ((+localStorage.getItem(LS_SEEDED) || 0) < PRESETS_VERSION) {
    addPresets();
    localStorage.setItem(LS_SEEDED, String(PRESETS_VERSION));
  }
  $('#btn-restore').addEventListener('click', () => {
    const n = addPresets();
    renderLibrary();
    toast(n ? `Restored ${n} preset mix${n === 1 ? '' : 'es'}.` : 'All presets are already in your library.');
  });

  /* ---------------- Discover (curated feed) ---------------- */
  // feed.json is rebuilt daily by a GitHub Action from trusted channels (feed/sources.json):
  // long, embeddable uploads only, with a mute list for the loud stuff. No API key, no search, no tracking.
  const FEED_URLS = ['feed.json', 'https://raw.githubusercontent.com/davidpirneci/lull/main/feed.json'];
  const discover = { items: null, loadedAt: 0, filter: null, error: false };
  async function loadDiscover() {
    if (discover.items && Date.now() - discover.loadedAt < 10 * 60000) { renderDiscover(); return; }
    if (!discover.items) { $('#disc-list').innerHTML = '<li class="empty">Loading…</li>'; }
    for (const url of FEED_URLS) {
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (!res.ok) continue;
        const data = await res.json();
        if (!Array.isArray(data.items)) continue;
        discover.items = data.items; discover.updated = data.updated; discover.loadedAt = Date.now(); discover.error = false;
        break;
      } catch {}
    }
    if (!discover.items) discover.error = true;
    renderDiscover();
  }
  const ago = (iso) => {
    const d = (Date.now() - Date.parse(iso)) / 86400000;
    if (!isFinite(d)) return '';
    if (d < 1) return 'today';
    if (d < 2) return 'yesterday';
    if (d < 30) return `${Math.floor(d)} days ago`;
    if (d < 365) return `${Math.floor(d / 30)} mo ago`;
    return `${Math.floor(d / 365)} y ago`;
  };
  const mins = (m) => (m == null ? '' : m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' m' : ''}` : `${m} m`);
  const inLibrary = (ref) => state.library.find((x) => x.source === 'youtube' && x.ref === ref);
  function addFromFeed(it, { play = false } = {}) {
    let item = inLibrary(it.id);
    if (!item) {
      item = { id: uid(), title: it.title, author: it.channel, source: 'youtube', ref: it.id, tag: it.station, addedAt: Date.now() };
      state.library.push(item);
      saveLib();
      renderLibrary();
      if (!play) toast(`Added to ${it.station}.`);
    }
    if (play) playItem(item.id);
    renderDiscover();
  }
  function renderDiscover() {
    const list = $('#disc-list');
    const items = discover.items || [];
    const stations = [...PRESET_ORDER, ...new Set(items.map((i) => i.station))].filter((t, i, a) => a.indexOf(t) === i && items.some((x) => x.station === t));
    if (discover.filter == null) discover.filter = stations.includes(state.prefs.filter) ? state.prefs.filter : 'all';
    if (discover.filter !== 'all' && !stations.includes(discover.filter)) discover.filter = 'all';
    $('#disc-filter').replaceChildren(...['all', ...stations].map((t) => {
      const b = document.createElement('button');
      b.className = 'chip' + (t === discover.filter ? ' on' : '');
      b.textContent = t;
      b.onclick = () => { discover.filter = t; renderDiscover(); list.scrollTop = 0; };
      return b;
    }));
    $('#disc-updated').textContent = discover.updated ? `Refreshed ${ago(discover.updated)}` : '';
    if (discover.error) { list.innerHTML = "<li class=\"empty\">Couldn't load the feed. It's built daily on GitHub; check back later.</li>"; return; }
    const shown = items.filter((i) => discover.filter === 'all' || i.station === discover.filter);
    if (!shown.length) { list.innerHTML = '<li class="empty">No new uploads here yet. The feed refreshes daily.</li>'; return; }
    list.replaceChildren(...shown.map((it) => {
      const have = inLibrary(it.id);
      const li = document.createElement('li');
      li.className = 'lib-item disc-item' + (have ? ' have' : '') + (have && have.id === state.currentId ? ' current' : '');
      const th = document.createElement('img'); th.loading = 'lazy'; th.alt = ''; th.className = 'thumb';
      th.src = `https://i.ytimg.com/vi/${it.id}/mqdefault.jpg`;
      const t = document.createElement('span'); t.className = 't'; t.textContent = it.title; t.title = it.title;
      const m = document.createElement('span'); m.className = 'meta';
      m.textContent = [it.channel, discover.filter === 'all' ? it.station : '', mins(it.mins), ago(it.published)].filter(Boolean).join(' · ');
      const add = document.createElement('button'); add.className = 'del add';
      add.innerHTML = have ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
      add.title = have ? `In your library (${have.tag})` : `Add to ${it.station}`;
      add.setAttribute('aria-label', have ? `${it.title} is in your library` : `Add ${it.title} to ${it.station}`);
      add.disabled = !!have;
      add.onclick = (e) => { e.stopPropagation(); addFromFeed(it); };
      add.onkeydown = (e) => e.stopPropagation();
      li.append(th, t, m, add);
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      li.setAttribute('aria-label', `Play ${it.title}`);
      li.onclick = () => addFromFeed(it, { play: true });
      li.onkeydown = (e) => {
        if (e.target !== li) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); addFromFeed(it, { play: true }); }
      };
      return li;
    }));
  }

  /* ---------------- Export / import ---------------- */

  $('#btn-export').addEventListener('click', () => {
    const data = { app: 'lull', version: 1, exportedAt: new Date().toISOString(), items: state.library.filter((x) => x.source === 'youtube') };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'lull-library.json';
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Exported YouTube items. Local files stay in the browser; keep your originals.');
  });
  $('#import-file').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      let n = 0;
      for (const it of data.items || []) {
        if (it.source !== 'youtube' || !/^[\w-]{11}$/.test(it.ref)) continue;
        if (state.library.some((x) => x.source === 'youtube' && x.ref === it.ref)) continue;
        state.library.push({ id: uid(), title: String(it.title || it.ref).slice(0, 300), source: 'youtube', ref: it.ref, tag: String(it.tag || 'unsorted').slice(0, 40), addedAt: Date.now() });
        n++;
      }
      saveLib(); renderLibrary(); toast(`Imported ${n} item${n === 1 ? '' : 's'}.`);
    } catch { toast('That file is not a lull export.'); }
  });

  /* ---------------- Rendering ---------------- */

  function renderSub() {
    const item = byId(state.currentId);
    $('#now-sub').textContent = item ? (item.author || (item.source === 'local' ? 'local file' : '')) : '';
  }

  let lastShownId = null;
  function renderNow() {
    const shownId = state.currentId;
    if (shownId !== lastShownId) {
      lastShownId = shownId;
      for (const el of [$('#now-title'), $('#now-tag'), $('#now-sub')]) { el.classList.remove('fade-swap'); void el.offsetWidth; el.classList.add('fade-swap'); }
    }
    const item = byId(state.currentId);
    const touch = matchMedia('(hover: none)').matches;
    $('#now-title').textContent = item ? item.title : (state.library.length ? (touch ? 'Tap play to begin' : 'Press space to begin') : 'Add some music to begin');
    $('#now-tag').textContent = item ? item.tag : (state.prefs.filter !== 'all' ? state.prefs.filter : '');
    document.title = item ? `${item.title} · lull` : 'lull';
    renderSub();
    if (!item || $('#art-img').dataset.ref !== (item && item.ref)) {
      renderArt(item);
      updatePalette(item);
      if (item) $('#art-img').dataset.ref = item.ref;
    }
  }

  // Stations: presets first in their fixed order, then your own tags A-Z.
  function allTags() {
    const present = new Set(state.library.map((x) => x.tag));
    return [...PRESET_ORDER.filter((t) => present.has(t)), ...[...present].filter((t) => !PRESETS[t]).sort()];
  }

  function renderStations() {
    const tags = allTags();
    const box = $('#stations');
    box.replaceChildren(...[...tags, 'all'].map((t) => {
      const b = document.createElement('button');
      b.className = 'station' + (t === state.prefs.filter ? ' on' : '');
      b.textContent = t;
      b.setAttribute('aria-pressed', String(t === state.prefs.filter));
      b.onclick = () => selectStation(t);
      return b;
    }));
    const on = box.querySelector('.on');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function selectStation(t) {
    const changed = state.prefs.filter !== t;
    state.prefs.filter = t;
    savePrefs();
    renderLibrary();
    if (!changed && state.currentId) return;
    const q = queue();
    if (!q.length) return;
    const inStation = q.some((x) => x.id === state.currentId);
    if (!inStation || !state.currentId) {
      const pick = state.prefs.shuffle ? q[Math.floor(Math.random() * q.length)] : q[0];
      playItem(pick.id, { autoplay: state.playing || state.wantPlaying || changed });
    }
  }

  function renderLibrary() {
    if (!state.currentId) renderNow();
    const tags = allTags();
    if (state.prefs.filter !== 'all' && !tags.includes(state.prefs.filter)) state.prefs.filter = 'all';

    const chips = $('#tag-filter');
    chips.replaceChildren(...['all', ...tags].map((t) => {
      const b = document.createElement('button');
      b.className = 'chip' + (t === state.prefs.filter ? ' on' : '');
      b.textContent = t;
      b.onclick = () => { state.prefs.filter = t; savePrefs(); renderLibrary(); };
      return b;
    }));
    renderStations();
    $('#tag-suggestions').replaceChildren(...tags.map((t) => Object.assign(document.createElement('option'), { value: t })));

    const list = $('#lib-list');
    const items = queue();
    if (!items.length) {
      list.innerHTML = '<li class="empty">Nothing here yet. Press A to add YouTube links or drop audio files anywhere.</li>';
      return;
    }
    list.replaceChildren(...items.map((it) => {
      const li = document.createElement('li');
      li.className = 'lib-item' + (it.id === state.currentId ? ' current' : '');
      const t = document.createElement('span'); t.className = 't'; t.textContent = it.title; t.title = it.title;
      const m = document.createElement('span'); m.className = 'meta'; m.textContent = [it.author || (it.source === 'local' ? 'local file' : 'youtube'), state.prefs.filter === 'all' ? it.tag : ''].filter(Boolean).join(' · ');
      const del = document.createElement('button'); del.className = 'del'; del.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>'; del.title = 'Remove';
      del.setAttribute('aria-label', `Remove ${it.title}`);
      del.onclick = (e) => { e.stopPropagation(); removeItem(it.id); };
      del.onkeydown = (e) => e.stopPropagation();
      let th;
      if (it.source === 'youtube') {
        th = document.createElement('img'); th.loading = 'lazy'; th.alt = '';
        th.src = `https://i.ytimg.com/vi/${it.ref}/mqdefault.jpg`;
      } else {
        th = document.createElement('span'); th.textContent = '♪'; th.classList.add('local');
      }
      th.classList.add('thumb');
      li.append(th, t, m, del);
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      li.setAttribute('aria-label', `Play ${it.title}`);
      li.onclick = () => playItem(it.id);
      li.onkeydown = (e) => {
        if (e.target !== li) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); playItem(it.id); }
      };
      return li;
    }));
  }

  /* ---------------- Panels, toast, idle ---------------- */

  const sheets = ['add', 'library', 'settings', 'discover'];
  const anyOpen = () => sheets.some((id) => !$('#' + id).hidden);
  function syncScrim() {
    $('#scrim').hidden = $('#library').hidden && $('#settings').hidden && $('#discover').hidden;
    $('#btn-settings').setAttribute('aria-expanded', String(!$('#settings').hidden));
    if (anyOpen()) document.body.classList.remove('idle');
  }
  function openModal(id) {
    sheets.forEach((s) => { if (s !== id) $('#' + s).hidden = true; });
    $('#' + id).hidden = false;
    syncScrim();
    if (id === 'add' && matchMedia('(hover: hover)').matches) setTimeout(() => $('#add-tag').focus(), 0);
    if (id === 'library') { const cur = $('.lib-item.current'); if (cur) cur.scrollIntoView({ block: 'center' }); }
    if (id === 'discover') loadDiscover();
  }
  function togglePanel(id) { $('#' + id).hidden ? openModal(id) : closeAll(); }
  function closeAll() { sheets.forEach((s) => { $('#' + s).hidden = true; }); $('#add-status').textContent = ''; syncScrim(); }
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeAll));
  $('#add').addEventListener('click', (e) => { if (e.target.id === 'add') closeAll(); });
  $('#scrim').addEventListener('click', closeAll);

  let toastT;
  function toast(msg, action) {
    const t = $('#toast');
    const text = document.createElement('span');
    text.textContent = msg;
    t.replaceChildren(text);
    if (action) {
      const b = document.createElement('button');
      b.className = 'toast-action';
      b.textContent = action.label;
      b.onclick = () => { clearTimeout(toastT); t.hidden = true; action.run(); };
      t.append(b);
    }
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.hidden = true; }, (action && action.duration) || 3500);
  }

  // Idle: controls fade after 4 s. Deep idle: after 12 s the title fades too and the artwork shows in full.
  const IDLE_MS = 4000, DEEP_MS = 12000;
  let idleT, deepT, swallowClick = false;
  function wake() {
    document.body.classList.remove('idle', 'deep');
    clearTimeout(idleT); clearTimeout(deepT);
    idleT = setTimeout(() => {
      if (state.playing && !anyOpen()) document.body.classList.add('idle');
    }, IDLE_MS);
    deepT = setTimeout(() => {
      if (state.playing && !anyOpen()) document.body.classList.add('idle', 'deep');
    }, DEEP_MS);
  }
  // Focus view on demand: tap the cover or press Z. Small mouse jitters right after don't wake it.
  let zenGraceUntil = 0;
  function enterFocusView() {
    if (!state.playing) toggle();
    closeAll();
    clearTimeout(idleT); clearTimeout(deepT);
    zenGraceUntil = Date.now() + 1500;
    document.body.classList.add('idle', 'deep');
  }
  $('#cover').addEventListener('click', enterFocusView);

  // On touch, the first tap on a faded screen only brings the UI back; it must not hit an invisible button.
  window.addEventListener('pointerdown', (e) => {
    swallowClick = e.pointerType !== 'mouse' && document.body.classList.contains('idle');
    wake();
  }, true);
  window.addEventListener('click', (e) => {
    if (swallowClick) { swallowClick = false; e.stopPropagation(); e.preventDefault(); }
  }, true);
  window.addEventListener('mousemove', () => { if (Date.now() > zenGraceUntil) wake(); }, { passive: true });
  ['keydown', 'wheel'].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));

  /* ---------------- Palette from artwork ---------------- */

  const DEFAULT_PALETTE = { c1: [38, 45, 61], c2: [167, 15, 43], c3: [264, 22, 45] }; // hsl: brass, sage, dusk
  const paletteCache = new Map();

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return [0, 0, l * 100];
    const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s * 100, l * 100];
  }
  const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const hsl = ([h, s, l]) => `hsl(${h.toFixed(0)} ${s.toFixed(0)}% ${l.toFixed(0)}%)`;

  // Picks up to three distinct, characterful colours from an image. Saturated mid-tones win over greys.
  function extractPalette(img) {
    const W = 48, H = 27;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, W, H);
    const px = ctx.getImageData(0, 0, W, H).data;
    const buckets = new Map();
    for (let i = 0; i < px.length; i += 4) {
      const [h, sat, l] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
      if (l < 7 || l > 94) continue;
      const key = sat < 12 ? `g${Math.round(l / 12)}` : `${Math.round(h / 20)}_${Math.round(l / 25)}`;
      const w = 1 + (sat / 100) * 4 * (1 - Math.abs(l - 50) / 60);
      const b = buckets.get(key) || { h: 0, s: 0, l: 0, w: 0, hx: 0, hy: 0 };
      b.hx += Math.cos(h * Math.PI / 180) * w; b.hy += Math.sin(h * Math.PI / 180) * w;
      b.s += sat * w; b.l += l * w; b.w += w;
      buckets.set(key, b);
    }
    const cols = [...buckets.values()].map((b) => [
      (Math.atan2(b.hy, b.hx) * 180 / Math.PI + 360) % 360, b.s / b.w, b.l / b.w, b.w,
    ]).sort((a, b) => b[3] - a[3]);
    if (!cols.length) return DEFAULT_PALETTE;
    const picks = [cols[0]];
    for (const col of cols) {
      if (picks.length === 3) break;
      if (picks.every((p) => hueDist(p[0], col[0]) > 28 || Math.abs(p[2] - col[2]) > 22)) picks.push(col);
    }
    while (picks.length < 3) { const b = picks[0]; picks.push([(b[0] + 35 * picks.length) % 360, b[1] * 0.8, b[2]]); }
    const [c1, c2, c3] = picks.map(([h, sat, l]) => [h, sat, l]);
    return { c1, c2, c3 };
  }

  // Local files have no artwork: derive a calm, stable palette from the title instead.
  function paletteFromText(text) {
    let hsh = 0;
    for (const ch of text) hsh = (hsh * 31 + ch.codePointAt(0)) >>> 0;
    const h = hsh % 360;
    return { c1: [h, 45, 55], c2: [(h + 40) % 360, 30, 45], c3: [(h + 300) % 360, 25, 45] };
  }

  // Turns raw picks into UI colours: glow fields, a readable accent, and a near-black tinted base.
  function applyPalette(p) {
    const root = document.documentElement.style;
    const glow = ([h, sat, l]) => [h, clamp(sat, 18, 70), clamp(l, 38, 58)];
    const lead = [p.c1, p.c2, p.c3].sort((a, b) => b[1] - a[1])[0];   // most colourful pick leads the accent
    const grey = lead[1] < 12;
    const accent = grey ? [38, 25, 74] : [lead[0], clamp(lead[1], 38, 72), clamp(72 + (50 - lead[2]) * 0.1, 66, 78)];
    const bg = [p.c1[0], grey ? 4 : clamp(p.c1[1] * 0.35, 6, 22), 5.5];
    root.setProperty('--c1', hsl(glow(p.c1)));
    root.setProperty('--c2', hsl(glow(p.c2)));
    root.setProperty('--c3', hsl(glow(p.c3)));
    root.setProperty('--accent', hsl(accent));
    root.setProperty('--bg', hsl(bg));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = hsl(bg);
  }

  function updatePalette(item) {
    if (!item) { applyPalette(DEFAULT_PALETTE); return; }
    if (item.source !== 'youtube') { applyPalette(paletteFromText(item.title)); return; }
    if (paletteCache.has(item.ref)) { applyPalette(paletteCache.get(item.ref)); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';           // i.ytimg.com allows CORS, so the canvas stays readable
    img.onload = () => {
      try {
        const p = extractPalette(img);
        paletteCache.set(item.ref, p);
        if (state.currentId === item.id) applyPalette(p);
      } catch { /* tainted canvas or decode issue: keep current colours */ }
    };
    img.src = `https://i.ytimg.com/vi/${item.ref}/mqdefault.jpg`;   // 320x180, no letterbox bars, small
  }

  // Artwork for the current item: YouTube thumbnail in the best size it has.
  // Finds the real picture inside a thumbnail: many YouTube thumbnails are a square or portrait cover
  // padded with black (or near-black) bars. Returns the content box in source pixels.
  function findContentBox(img) {
    const W = 160, H = Math.round(160 * img.naturalHeight / img.naturalWidth);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, W, H);
    const d = ctx.getImageData(0, 0, W, H).data;
    const lum = (x, y) => { const k = (y * W + x) * 4; return 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]; };
    // A bar column/row is uniformly near-black. Dark artwork has texture, so it fails the max test.
    const colIsBar = (x) => { let sum = 0, max = 0; for (let y = 0; y < H; y++) { const l = lum(x, y); sum += l; if (l > max) max = l; } return sum / H < 8 && max < 22; };
    const rowIsBar = (y) => { let sum = 0, max = 0; for (let x = 0; x < W; x++) { const l = lum(x, y); sum += l; if (l > max) max = l; } return sum / W < 8 && max < 22; };
    let l = 0, r = W - 1, t = 0, b = H - 1;
    while (l < W / 2 && colIsBar(l)) l++;
    while (r > W / 2 && colIsBar(r)) r--;
    while (t < H / 2 && rowIsBar(t)) t++;
    while (b > H / 2 && rowIsBar(b)) b--;
    // Only crop real bars (> 3% per side); a thin dark edge belongs to the artwork.
    if (l < W * 0.03) l = 0;
    if (W - 1 - r < W * 0.03) r = W - 1;
    if (t < H * 0.03) t = 0;
    if (H - 1 - b < H * 0.03) b = H - 1;
    if (!l && !t && r === W - 1 && b === H - 1) return { full: true };
    // Real bars are symmetric and on one axis only (pillarbox OR letterbox). Dark artwork rarely is,
    // so anything else is left untouched rather than risk cutting the picture.
    const pillar = l > 0 && r < W - 1 && Math.abs(l - (W - 1 - r)) <= W * 0.03;
    const letter = t > 0 && b < H - 1 && Math.abs(t - (H - 1 - b)) <= H * 0.03;
    if (pillar) { t = 0; b = H - 1; } else if (letter) { l = 0; r = W - 1; } else return { full: true };
    // Refine each trimmed edge at full resolution so the crop is pixel-exact: no bar left, no artwork lost.
    const FW = img.naturalWidth, FH = img.naturalHeight;
    const fc = document.createElement('canvas'); fc.width = FW; fc.height = FH;
    const fctx = fc.getContext('2d', { willReadFrequently: true });
    fctx.drawImage(img, 0, 0);
    const fd = fctx.getImageData(0, 0, FW, FH).data;
    const flum = (x, y) => { const k = (y * FW + x) * 4; return 0.2126 * fd[k] + 0.7152 * fd[k + 1] + 0.0722 * fd[k + 2]; };
    const fColBar = (x) => { for (let y = 0; y < FH; y += 2) if (flum(x, y) > 22) return false; return true; };
    const fRowBar = (y) => { for (let x = 0; x < FW; x += 2) if (flum(x, y) > 22) return false; return true; };
    const sx = FW / W, sy = FH / H;
    let L = 0, R = FW - 1, T = 0, B = FH - 1;
    if (l) { L = Math.max(0, Math.floor((l - 1) * sx)); while (L < FW / 2 && fColBar(L)) L++; }
    if (r < W - 1) { R = Math.min(FW - 1, Math.ceil((r + 2) * sx)); while (R > FW / 2 && fColBar(R)) R--; }
    if (t) { T = Math.max(0, Math.floor((t - 1) * sy)); while (T < FH / 2 && fRowBar(T)) T++; }
    if (b < H - 1) { B = Math.min(FH - 1, Math.ceil((b + 2) * sy)); while (B > FH / 2 && fRowBar(B)) B--; }
    const w = R - L + 1, h = B - T + 1, ratio = w / h;
    // Accept only the shapes covers actually come in: square, 4:3 / 3:4, or 16:9 (a letterboxed hq thumbnail).
    const near = (x, target) => Math.abs(x / target - 1) <= 0.04;
    if (![1, 4 / 3, 3 / 4, 16 / 9].some((tgt) => near(ratio, tgt))) return { full: true };
    return { x: L, y: T, w, h, full: false };
  }

  let artUrl = null;
  function renderArt(item) {
    const has = !!(item && item.source === 'youtube');
    document.body.classList.toggle('has-art', has);
    if (!has) return;
    const base = `https://i.ytimg.com/vi/${item.ref}/`;
    const cover = $('#cover-img');
    cover.classList.add('swapping');
    const show = (src, ratio) => {
      if (state.currentId !== item.id) return;   // a newer item took over while this loaded
      document.documentElement.style.setProperty('--art-ratio', String(ratio));
      $('#art-bg').src = src;
      $('#art-img').src = src;
      cover.onload = () => cover.classList.remove('swapping');
      cover.src = src;
    };
    const probe = new Image();
    probe.crossOrigin = 'anonymous';             // i.ytimg.com allows CORS, so we can read pixels to trim bars
    probe.onload = () => {
      // maxresdefault doesn't exist for every video; YouTube then serves a 120px placeholder.
      if (probe.naturalWidth <= 120 && probe.src.endsWith('maxresdefault.jpg')) { probe.src = base + 'hqdefault.jpg'; return; }
      let box;
      try { box = findContentBox(probe); } catch { box = null; }
      if (!box || box.full || box.w < 40 || box.h < 40) { show(probe.src, probe.naturalWidth / probe.naturalHeight); return; }
      const c = document.createElement('canvas'); c.width = box.w; c.height = box.h;
      c.getContext('2d').drawImage(probe, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
      c.toBlob((blob) => {
        if (!blob) { show(probe.src, 16 / 9); return; }
        if (artUrl) URL.revokeObjectURL(artUrl);
        artUrl = URL.createObjectURL(blob);
        show(artUrl, box.w / box.h);
      }, 'image/jpeg', 0.92);
    };
    probe.onerror = () => { if (!probe.src.endsWith('hqdefault.jpg')) probe.src = base + 'hqdefault.jpg'; };
    probe.src = base + 'maxresdefault.jpg';
  }

  /* ---------------- Wiring ---------------- */

  $('#btn-prev').innerHTML = ICON.prev;
  $('#btn-next').innerHTML = ICON.next;
  setPlaying(false);

  $('#btn-play').addEventListener('click', toggle);
  $('#btn-next').addEventListener('click', () => next());
  $('#btn-prev').addEventListener('click', prev);
  $('#btn-add').addEventListener('click', () => openModal('add'));
  $('#btn-library').addEventListener('click', () => togglePanel('library'));
  $('#btn-discover').addEventListener('click', () => togglePanel('discover'));
  $('#btn-settings').addEventListener('click', () => togglePanel('settings'));
  document.querySelectorAll('#timer-seg button').forEach((b) => b.addEventListener('click', () => setTimer(+b.dataset.min)));
  $('#btn-noise').addEventListener('click', () => setNoise(!noise.on));
  $('#btn-full').addEventListener('click', toggleFull);

  const vol = $('#vol');
  vol.value = state.prefs.vol;
  vol.addEventListener('input', () => setVolume(+vol.value));
  const nvol = $('#noise-vol');
  nvol.value = state.prefs.noiseVol;
  nvol.addEventListener('input', () => {
    state.prefs.noiseVol = +nvol.value; savePrefs();
    if (noise.on) noise.gain.gain.setTargetAtTime(state.prefs.noiseVol / 100 * 0.6, noise.ctx.currentTime, 0.1);
  });

  const shuffleBtn = $('#btn-shuffle');
  const setShuffle = (on) => { state.prefs.shuffle = on; savePrefs(); pressed(shuffleBtn, on); };
  setShuffle(state.prefs.shuffle);
  shuffleBtn.addEventListener('click', () => setShuffle(!state.prefs.shuffle));

  const videoBtn = $('#btn-video');
  const setVideo = (on) => { state.prefs.video = on; savePrefs(); pressed(videoBtn, on); document.body.classList.toggle('video-on', on); syncAudioOnly(); };
  setVideo(state.prefs.video);
  videoBtn.addEventListener('click', () => setVideo(!state.prefs.video));

  function toggleFull() {
    if (!document.fullscreenEnabled) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  }

  /* ---------------- Device quirks ---------------- */

  const isIOS = /iP(hone|ad|od)/.test(navigator.platform) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || /iPhone|iPad/.test(navigator.userAgent);
  // iPhone has no element fullscreen; "Add to Home Screen" gives the same effect.
  if (!document.fullscreenEnabled) $('#btn-full').hidden = true;
  // iOS ignores page volume; hardware buttons only.
  const probe = new Audio(); probe.volume = 0.5;
  if (probe.volume !== 0.5 || isIOS) $('#row-vol').hidden = true;
  // Let Web Audio (noise, chime) play even with the iPhone silent switch on.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  if (isIOS) {
    $('#settings-hint').textContent = 'iPhone: YouTube stops when the screen locks or you leave Safari. Turn on "screen on" for long sessions. Your own audio files keep playing in the background.';
  } else if (/Android/.test(navigator.userAgent)) {
    $('#settings-hint').textContent = 'Android: YouTube may pause when the screen turns off. "screen on" keeps it awake. Your own audio files keep playing in the background.';
  }

  /* ---------------- Keep screen on (Wake Lock) ---------------- */

  const awakeBtn = $('#btn-awake');
  var wakeLock = null; // var: setPlaying() may call applyWakeLock() before this line runs
  async function applyWakeLock() {
    const want = state.prefs.awake && state.playing && document.visibilityState === 'visible';
    try {
      if (want && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!want && wakeLock) {
        await wakeLock.release(); wakeLock = null;
      }
    } catch { wakeLock = null; }
  }
  if (!('wakeLock' in navigator)) awakeBtn.hidden = true;
  const setAwake = (on) => { state.prefs.awake = on; savePrefs(); pressed(awakeBtn, on); applyWakeLock(); };
  setAwake(!!state.prefs.awake);
  awakeBtn.addEventListener('click', () => setAwake(!state.prefs.awake));
  document.addEventListener('visibilitychange', applyWakeLock);

  window.addEventListener('keydown', (e) => {
    if (e.target.matches('input[type=text], textarea')) { if (e.key === 'Escape') { e.target.blur(); closeAll(); } return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.matches('input[type=range]') && e.key.startsWith('Arrow')) return;
    const k = e.key.toLowerCase();
    const actions = {
      ' ': toggle, k: toggle,
      n: () => next(), p: prev,
      arrowright: () => eng() && eng().seek(eng().time() + 10),
      arrowleft: () => eng() && eng().seek(Math.max(0, eng().time() - 10)),
      arrowup: () => { vol.value = Math.min(100, state.prefs.vol + 5); setVolume(+vol.value); },
      arrowdown: () => { vol.value = Math.max(0, state.prefs.vol - 5); setVolume(+vol.value); },
      l: () => togglePanel('library'),
      d: () => togglePanel('discover'),
      o: () => togglePanel('settings'),
      a: () => openModal('add'),
      s: () => setShuffle(!state.prefs.shuffle),
      v: () => setVideo(!state.prefs.video),
      b: () => setNoise(!noise.on),
      t: cycleTimer,
      f: toggleFull,
      z: enterFocusView,
      escape: closeAll,
    };
    if (actions[k]) { e.preventDefault(); actions[k](); }
  });

  collectOrphanFiles();

  // YouTube refuses embeds on raw-IP origins like http://127.0.0.1 ("Video unavailable", error 150/153),
  // but accepts http://localhost. Offer the switch. Note: the library is stored per origin.
  const onIpHost = /^(\d{1,3}\.){3}\d{1,3}$|^\[?::1\]?$/.test(location.hostname);
  function suggestLocalhost() {
    const url = `${location.protocol}//localhost${location.port ? ':' + location.port : ''}${location.pathname}`;
    toast("YouTube won't play on an IP address. Open lull via localhost instead.", { label: 'Switch', duration: 15000, run: () => { location.href = url; } });
  }
  if (onIpHost && state.library.some((x) => x.source === 'youtube')) suggestLocalhost();

  // Restore last item (paused) so you can pick up where you left off.
  renderLibrary();
  const resume = store.load(LS_RESUME, null);
  if (resume && byId(resume.id)) playItem(resume.id, { autoplay: false, startAt: resume.t || 0 });
  else { localStorage.removeItem(LS_RESUME); renderNow(); }
  requestAnimationFrame(tick);

  // Installable + offline shell (needs http(s), not file://)
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
