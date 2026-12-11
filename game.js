// SUPERSTAR — Rajini Card Battle (v23)
// Removed Naattukku Oru Nallavan, Guaranteed Collection Card Face Rendering,
// Chat Drawer/Bubble Visibility, PeerJS Chat Sync, Live Turn Timer & 5-Stage Poster Resolution.

(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  const esc = v => String(v).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const STATS = ["power", "mass", "style", "punch"];
  const STAT_LABELS = { power: "POWER", mass: "MASS", style: "STYLE", punch: "PUNCH" };
  const STORAGE_KEY = "superstar_rajini_save_v24";
  const POSTER_CACHE_KEY = "rajini_posters_v24";
  const TURN_SECONDS = 20;

  [
    "rajini_posters_v3", "rajini_posters_v4", "rajini_posters_v17",
    "rajini_posters_v18", "rajini_posters_v19", "rajini_posters_v20",
    "rajini_posters_v21", "rajini_posters_v22", "rajini_posters_v23"
  ].forEach(k => {
    try { localStorage.removeItem(k); } catch (_) {}
  });

  function migrateSave() {
    if (localStorage.getItem(STORAGE_KEY)) return;
    const prev =
      localStorage.getItem("superstar_rajini_save_v23") || localStorage.getItem("superstar_rajini_save_v22") ||
      localStorage.getItem("superstar_rajini_save_v21") ||
      localStorage.getItem("superstar_rajini_save_v20") ||
      localStorage.getItem("superstar_rajini_save_v19");
    if (prev) {
      try { localStorage.setItem(STORAGE_KEY, prev); } catch (_) {}
    }
  }
  migrateSave();

  const STARTER_TITLES = [
    "Apoorva Raagangal", "16 Vayathinile", "Thillu Mullu", "Padikkadavan", "Manithan",
    "Moondru Mudichu", "Mullum Malarum", "Siva", "Moondru Mugam"
  ];
  const STARTER_IDS = STARTER_TITLES
    .map(title => CARDS.find(c => c.title === title))
    .filter(Boolean)
    .map(c => c.id);

  const ACHIEVEMENTS = [
    { id: "first_win", title: "First Punch", desc: "Win your first card battle", check: s => s.wins >= 1 },
    { id: "streak_3", title: "Style Mannan", desc: "Achieve a 3-match win streak", check: s => s.bestStreak >= 3 },
    { id: "streak_5", title: "Unstoppable", desc: "Achieve a 5-match win streak", check: s => s.bestStreak >= 5 },
    { id: "wins_10", title: "Box Office Hit", desc: "Win 10 total matches", check: s => s.wins >= 10 },
    { id: "wins_25", title: "Blockbuster King", desc: "Win 25 total matches", check: s => s.wins >= 25 },
    { id: "win_4p", title: "4-Way Thalaivar", desc: "Win a 4-Player battle", check: s => s.wins4p >= 1 },
    { id: "baashha_tie", title: "Naan Oru Thadava Sonna...", desc: "Win a tie using Baashha's ability", check: s => s.baashhaTies >= 1 },
    { id: "ability_10", title: "Mass Appeal", desc: "Trigger special card abilities 10 times", check: s => s.abilitiesUsed >= 10 },
    { id: "pack_1", title: "Collector's Debut", desc: "Open your first Card Pack", check: s => s.packsOpened >= 1 },
    { id: "cards_20", title: "Silver Jubilee", desc: "Unlock 20 Rajinikanth films", check: s => s.unlocked.length >= 20 },
    { id: "cards_40", title: "Golden Jubilee", desc: "Unlock 40 Rajinikanth films", check: s => s.unlocked.length >= 40 },
    { id: "cards_64", title: "Complete Filmography", desc: "Unlock all 63 Rajinikanth films", check: s => s.unlocked.length >= CARDS.length },
    { id: "superstar_win", title: "Superstar Showdown", desc: "Win a round with a Superstar-rarity card", check: s => s.superstarRoundWins >= 1 }
  ];

  function loadState() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch (_) {}
    const base = {
      name: "",
      lang: "en",
      theme: "dark",
      sound: true,
      diff: "normal",
      wins: 0,
      losses: 0,
      streak: 0,
      bestStreak: 0,
      wins4p: 0,
      packs: 1,
      packsOpened: 0,
      abilitiesUsed: 0,
      baashhaTies: 0,
      superstarRoundWins: 0,
      unlocked: [...STARTER_IDS],
      achUnlocked: []
    };
    if (!raw || typeof raw !== "object") return base;
    const merged = Object.assign(base, raw);
    const set = new Set([...STARTER_IDS, ...(Array.isArray(merged.unlocked) ? merged.unlocked : [])]);
    merged.unlocked = [...set].filter(id => CARD_IDX[id] !== undefined);
    if (!Array.isArray(merged.achUnlocked)) merged.achUnlocked = [];
    return merged;
  }

  const state = loadState();
  function saveState() {
    state.unlocked = [...new Set(state.unlocked)].filter(id => CARD_IDX[id] !== undefined);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function isGoldUnlocked() {
    return state.wins >= 3 || state.unlocked.length >= 15;
  }

  // ---------- Web Audio Sound Synthesizer ----------
  let audioCtx = null;
  function playTone(freq, dur, type, vol, delay) {
    if (!state.sound || document.hidden) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const t0 = audioCtx.currentTime + (delay || 0);
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(vol || 0.08, t0);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur);
    } catch (_) {}
  }

  const sfx = {
    click: () => playTone(520, 0.055, "sine", 0.06),
    flip: () => { playTone(320, 0.08, "triangle", 0.07); playTone(540, 0.09, "triangle", 0.06, 0.05); },
    win: () => { playTone(523.25, 0.12, "triangle", 0.09); playTone(659.25, 0.12, "triangle", 0.09, 0.09); playTone(783.99, 0.22, "triangle", 0.1, 0.18); },
    lose: () => { playTone(311.13, 0.14, "sawtooth", 0.05); playTone(233.08, 0.24, "sawtooth", 0.05, 0.11); },
    tie: () => { playTone(440, 0.1, "sine", 0.07); playTone(440, 0.12, "sine", 0.07, 0.12); },
    ability: () => { playTone(587.33, 0.09, "sine", 0.08); playTone(880, 0.18, "sine", 0.09, 0.07); },
    victory: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.24, "triangle", 0.1, i * 0.11));
    }
  };

  // ---------- Haptics (vibration feedback on supported phones) ----------
  const HAPTIC = { click: 8, flip: 12, win: [20, 40, 20], lose: 60, tie: 25, ability: 30, victory: [30, 50, 30, 50, 90] };
  Object.keys(HAPTIC).forEach(k => {
    const base = sfx[k];
    if (typeof base !== "function") return;
    sfx[k] = function () {
      try { if (state.sound && navigator.vibrate) navigator.vibrate(HAPTIC[k]); } catch (_) {}
      return base.apply(this, arguments);
    };
  });

  // ---------- Toast & Visual FX ----------
  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
  }

  function triggerSuperstarFX(big) {
    const fx = $("fx");
    if (!fx) return;
    fx.innerHTML = "";
    const flash = document.createElement("div");
    flash.className = big ? "flash" : "flash soft";
    fx.appendChild(flash);

    if (big) {
      document.body.classList.remove("shake");
      void document.body.offsetWidth;
      document.body.classList.add("shake");
      const tag = document.createElement("div");
      tag.className = "supertag";
      tag.textContent = "SUPERSTAR!";
      fx.appendChild(tag);
      for (let i = 0; i < 18; i++) {
        const sp = document.createElement("div");
        sp.className = "spark";
        const ang = (Math.PI * 2 * i) / 18;
        const dist = 80 + Math.random() * 140;
        sp.style.setProperty("--dx", `${Math.round(Math.cos(ang) * dist)}px`);
        sp.style.setProperty("--dy", `${Math.round(Math.sin(ang) * dist)}px`);
        sp.style.setProperty("--rot", `${Math.round(Math.random() * 360)}deg`);
        fx.appendChild(sp);
      }
    }
    setTimeout(() => { fx.innerHTML = ""; document.body.classList.remove("shake"); }, 1050);
  }

  // ---------- Poster Resolution & Uncropped Edge-to-Edge Fitter ----------
  let posterCache = {};
  try {
    const rawCache = JSON.parse(localStorage.getItem(POSTER_CACHE_KEY) || "{}");
    Object.keys(rawCache).forEach(k => {
      if (!CARD_IDX[k]) return;
      const e = rawCache[k];
      if (e && typeof e.thumb === "string" && e.thumb.startsWith("http")) {
        posterCache[k] = e;
      }
    });
  } catch (_) {}

  const posterInflight = new Map();
  let batchPromise = null;

  function savePosterCache() {
    try {
      const clean = {};
      Object.keys(posterCache).forEach(k => {
        if (!CARD_IDX[k]) return;
        const e = posterCache[k];
        if (e && typeof e.thumb === "string" && e.thumb.startsWith("http")) {
          clean[k] = e;
        }
      });
      localStorage.setItem(POSTER_CACHE_KEY, JSON.stringify(clean));
    } catch (_) {}
  }

  function isValidPosterUrl(url) {
    if (!url || typeof url !== "string") return false;
    const bad = /(commons-logo|wiki_letter|flag_of_|question_book|ambox|padlock|edit-clear|sound-openclipart|symbol_|crystal_clear|disambig|wikimedia-button|poweredby|\.svg(\?|$)|\.ogg|\.ogv|\.webm|\.pdf)/i;
    return !bad.test(url);
  }

  function isValidPosterFileTitle(fileTitle) {
    if (!fileTitle || typeof fileTitle !== "string") return false;
    const lower = fileTitle.toLowerCase();
    if (!/\.(jpe?g|png|webp)$/.test(lower)) return false;
    const bad = /(commons-logo|wiki_letter|flag_of_|question_book|ambox|padlock|edit-clear|symbol_|crystal_clear|disambig|star_full|star_empty|star_half|blue_pencil|red_pencil)/i;
    return !bad.test(lower);
  }

  function scoreFileTitle(fileTitle, cardTitle) {
    const f = fileTitle.toLowerCase();
    const slug = cardTitle.toLowerCase().replace(/[^a-z0-9]+/g, "");
    let score = 0;
    if (f.includes("poster")) score += 50;
    if (f.includes("title") || f.includes("cover") || f.includes("film")) score += 25;
    if (slug.length >= 4 && f.replace(/[^a-z0-9]+/g, "").includes(slug)) score += 40;
    if (/(19[789]\d|20[012]\d)/.test(f)) score += 15;
    if (f.includes("rajinikanth") && !f.includes("poster")) score -= 20;
    return score;
  }

  function makeVintagePosterDataUri(card) {
    const palettes = [
      ["#1f2937", "#0f172a", "#dfa938", "#fef3c7"],
      ["#1e3a8a", "#0f172a", "#60a5fa", "#eff6ff"],
      ["#4c1d95", "#1e1b4b", "#c084fc", "#f5f3ff"],
      ["#78350f", "#1c1917", "#f59e0b", "#fef3c7"],
      ["#7f1d1d", "#18181b", "#ffb404", "#fffbeb"]
    ];
    const [c1, c2, acc, txt] = palettes[card.rarity || 0];
    const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const words = card.title.toUpperCase().split(/\s+/);
    const mid = Math.ceil(words.length / 2);
    const line1 = esc(words.slice(0, mid).join(" "));
    const line2 = esc(words.slice(mid).join(" "));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 360" preserveAspectRatio="none">
      <defs>
        <radialGradient id="g" cx="50%" cy="38%" r="72%">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </radialGradient>
      </defs>
      <rect width="300" height="360" fill="url(#g)"/>
      <rect x="10" y="10" width="280" height="340" rx="8" fill="none" stroke="${acc}" stroke-width="2" stroke-opacity="0.68"/>
      <circle cx="150" cy="126" r="62" fill="${acc}" fill-opacity="0.12" stroke="${acc}" stroke-width="1.5" stroke-opacity="0.45"/>
      <polygon points="150,74 164,110 202,110 171,132 183,168 150,146 117,168 129,132 98,110 136,110" fill="${acc}" fill-opacity="0.9"/>
      <text x="150" y="216" text-anchor="middle" fill="${acc}" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" letter-spacing="3.5">SUPERSTAR RAJINIKANTH</text>
      <text x="150" y="248" text-anchor="middle" fill="${txt}" font-family="system-ui,sans-serif" font-size="21" font-weight="900" letter-spacing="1.2">${line1}</text>
      <text x="150" y="274" text-anchor="middle" fill="${txt}" font-family="system-ui,sans-serif" font-size="21" font-weight="900" letter-spacing="1.2">${line2}</text>
      <line x1="56" y1="296" x2="244" y2="296" stroke="${acc}" stroke-width="1" stroke-opacity="0.45"/>
      <text x="150" y="320" text-anchor="middle" fill="${acc}" font-family="system-ui,sans-serif" font-size="11.5" font-weight="700" letter-spacing="2.8">${esc(card.year || "TAMIL CINEMA")} • CLASSICS</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  async function batchFetchWikiPageImages(lang, titlePairs) {
    const found = {};
    const validPairs = titlePairs.filter(p => p.title);
    for (let i = 0; i < validPairs.length; i += 25) {
      const chunk = validPairs.slice(i, i + 25);
      const titlesParam = chunk.map(p => p.title).join("|");
      const apiUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail|original&pithumbsize=330&pilimit=50&pilicense=any&titles=${encodeURIComponent(titlesParam)}`;
      try {
        const res = await fetch(apiUrl);
        if (!res.ok) continue;
        const data = await res.json();
        const q = data && data.query;
        if (!q || !q.pages) continue;

        const normMap = {};
        (q.normalized || []).forEach(n => { normMap[n.from] = n.to; });
        const redirMap = {};
        (q.redirects || []).forEach(r => { redirMap[r.from] = r.to; });

        const pageImgByTitle = {};
        Object.values(q.pages).forEach(pg => {
          const thumb = (pg.thumbnail && pg.thumbnail.source) || "";
          const orig = (pg.original && pg.original.source) || "";
          const validThumb = isValidPosterUrl(thumb) ? thumb : "";
          const validOrig = isValidPosterUrl(orig) ? orig : "";
          if (pg.title && (validThumb || validOrig)) {
            pageImgByTitle[pg.title] = { thumb: validThumb || validOrig, orig: validOrig || validThumb };
          }
        });

        chunk.forEach(({ cardId, title }) => {
          let cur = title;
          for (let step = 0; step < 4; step++) {
            if (normMap[cur]) cur = normMap[cur];
            if (redirMap[cur]) cur = redirMap[cur];
          }
          if (pageImgByTitle[cur]) {
            found[cardId] = pageImgByTitle[cur];
          }
        });
      } catch (_) {}
    }
    return found;
  }

  async function batchFetchEmbeddedInfoboxImages(lang, titlePairs) {
    const found = {};
    const validPairs = titlePairs.filter(p => p.title);
    for (let i = 0; i < validPairs.length; i += 12) {
      const chunk = validPairs.slice(i, i + 12);
      const titlesParam = chunk.map(p => p.title).join("|");
      const apiUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=images&imlimit=max&titles=${encodeURIComponent(titlesParam)}`;
      try {
        const res = await fetch(apiUrl);
        if (!res.ok) continue;
        const data = await res.json();
        const q = data && data.query;
        if (!q || !q.pages) continue;

        const normMap = {};
        (q.normalized || []).forEach(n => { normMap[n.from] = n.to; });
        const redirMap = {};
        (q.redirects || []).forEach(r => { redirMap[r.from] = r.to; });

        const cardTitleByWiki = {};
        chunk.forEach(({ cardTitle, title }) => {
          let cur = title;
          for (let step = 0; step < 4; step++) {
            if (normMap[cur]) cur = normMap[cur];
            if (redirMap[cur]) cur = redirMap[cur];
          }
          cardTitleByWiki[cur] = cardTitle;
        });

        const fileByArticleTitle = {};
        const allFileTitles = new Set();

        Object.values(q.pages).forEach(pg => {
          if (!pg.title || !Array.isArray(pg.images)) return;
          const validImgs = pg.images.filter(im => isValidPosterFileTitle(im.title));
          if (!validImgs.length) return;
          const cTitle = cardTitleByWiki[pg.title] || pg.title;
          validImgs.sort((a, b) => scoreFileTitle(b.title, cTitle) - scoreFileTitle(a.title, cTitle));
          fileByArticleTitle[pg.title] = validImgs[0].title;
          allFileTitles.add(validImgs[0].title);
        });

        if (!allFileTitles.size) continue;

        const filesParam = [...allFileTitles].join("|");
        const iiUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url&iiurlwidth=330&titles=${encodeURIComponent(filesParam)}`;
        const iiRes = await fetch(iiUrl);
        if (!iiRes.ok) continue;
        const iiData = await iiRes.json();
        const iiPages = iiData && iiData.query && iiData.query.pages;
        if (!iiPages) continue;

        const iiNorm = {};
        (iiData.query.normalized || []).forEach(n => { iiNorm[n.from] = n.to; });

        const urlByFileTitle = {};
        Object.values(iiPages).forEach(fpg => {
          const info = Array.isArray(fpg.imageinfo) ? fpg.imageinfo[0] : null;
          if (!info || !fpg.title) return;
          const thumb = isValidPosterUrl(info.thumburl) ? info.thumburl : "";
          const orig = isValidPosterUrl(info.url) ? info.url : "";
          if (thumb || orig) {
            urlByFileTitle[fpg.title] = { thumb: thumb || orig, orig: orig || thumb };
          }
        });

        chunk.forEach(({ cardId, title }) => {
          let cur = title;
          for (let step = 0; step < 4; step++) {
            if (normMap[cur]) cur = normMap[cur];
            if (redirMap[cur]) cur = redirMap[cur];
          }
          let fileTitle = fileByArticleTitle[cur];
          if (fileTitle && iiNorm[fileTitle]) fileTitle = iiNorm[fileTitle];
          if (fileTitle && urlByFileTitle[fileTitle]) {
            found[cardId] = urlByFileTitle[fileTitle];
          }
        });
      } catch (_) {}
    }
    return found;
  }

  async function fetchRestSummaryPoster(lang, pageTitle) {
    if (!pageTitle) return null;
    try {
      const res = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (data.type === "disambiguation") return null;
      const thumb = (data.thumbnail && data.thumbnail.source) || "";
      const orig = (data.originalimage && data.originalimage.source) || "";
      const validThumb = isValidPosterUrl(thumb) ? thumb : "";
      const validOrig = isValidPosterUrl(orig) ? orig : "";
      if (validThumb || validOrig) {
        return { thumb: validThumb || validOrig, orig: validOrig || validThumb };
      }
    } catch (_) {}
    return null;
  }

  function prefetchAllMissingPosters() {
    if (batchPromise) return batchPromise;
    batchPromise = (async () => {
      const missing = CARDS.filter(c => !c.poster && !posterCache[c.id]);
      if (!missing.length) return;

      const en1 = await batchFetchWikiPageImages("en", missing.map(c => ({ cardId: c.id, title: c.wiki })));
      Object.assign(posterCache, en1);
      savePosterCache();

      const rem1 = missing.filter(c => !posterCache[c.id] && c.altWiki);
      if (rem1.length) {
        const en2 = await batchFetchWikiPageImages("en", rem1.map(c => ({ cardId: c.id, title: c.altWiki })));
        Object.assign(posterCache, en2);
        savePosterCache();
      }

      const rem2 = missing.filter(c => !posterCache[c.id] && c.taWiki);
      if (rem2.length) {
        const ta1 = await batchFetchWikiPageImages("ta", rem2.map(c => ({ cardId: c.id, title: c.taWiki })));
        Object.assign(posterCache, ta1);
        savePosterCache();
      }

      const rem3 = missing.filter(c => !posterCache[c.id]);
      if (rem3.length) {
        const embEn = await batchFetchEmbeddedInfoboxImages("en", rem3.map(c => ({ cardId: c.id, cardTitle: c.title, title: c.wiki })));
        Object.assign(posterCache, embEn);
        savePosterCache();
      }

      const rem4 = missing.filter(c => !posterCache[c.id] && c.taWiki);
      if (rem4.length) {
        const embTa = await batchFetchEmbeddedInfoboxImages("ta", rem4.map(c => ({ cardId: c.id, cardTitle: c.title, title: c.taWiki })));
        Object.assign(posterCache, embTa);
        savePosterCache();
      }

      const rem5 = missing.filter(c => !posterCache[c.id]);
      for (let i = 0; i < rem5.length; i += 6) {
        const slice = rem5.slice(i, i + 6);
        await Promise.all(slice.map(async c => {
          const hit =
            (await fetchRestSummaryPoster("en", c.wiki)) ||
            (await fetchRestSummaryPoster("en", c.altWiki)) ||
            (await fetchRestSummaryPoster("ta", c.taWiki));
          if (hit) posterCache[c.id] = hit;
        }));
        savePosterCache();
      }
    })();
    return batchPromise;
  }

  async function resolvePosterEntry(card) {
    if (card.poster) return { thumb: card.poster, orig: card.poster };
    if (posterCache[card.id]) return posterCache[card.id];
    if (posterInflight.has(card.id)) return posterInflight.get(card.id);

    const job = (async () => {
      await prefetchAllMissingPosters();
      const entry = posterCache[card.id] || (() => {
        const fb = makeVintagePosterDataUri(card);
        return { thumb: fb, orig: fb };
      })();
      posterInflight.delete(card.id);
      return entry;
    })();

    posterInflight.set(card.id, job);
    return job;
  }

  function bindCardPoster(frameEl, imgEl, card) {
    if (!frameEl || !imgEl || !card) return;
    frameEl.classList.add("loading");
    frameEl.classList.remove("has-poster", "is-fallback");
    imgEl.referrerPolicy = "no-referrer";

    // Immediately show vintage poster so card face is never blank while remote image loads
    const immediateFallback = makeVintagePosterDataUri(card);
    imgEl.hidden = false;
    imgEl.src = immediateFallback;
    frameEl.classList.add("is-fallback");

    const tryLoad = (url, nextFallbackUrl, isOrigRetry) => {
      const isSvgFallback = url.startsWith("data:image/svg+xml");
      imgEl.onload = () => {
        frameEl.classList.remove("loading");
        imgEl.hidden = false;
        if (isSvgFallback) {
          frameEl.classList.add("is-fallback");
          frameEl.classList.remove("has-poster");
          frameEl.style.removeProperty("--poster-bg");
        } else {
          frameEl.classList.remove("is-fallback");
          frameEl.classList.add("has-poster");
          frameEl.style.setProperty("--poster-bg", `url("${url}")`);
          if (isOrigRetry && posterCache[card.id]) {
            posterCache[card.id].thumb = url;
            savePosterCache();
          }
        }
      };
      imgEl.onerror = () => {
        if (nextFallbackUrl && nextFallbackUrl !== url) {
          tryLoad(nextFallbackUrl, immediateFallback, true);
        } else if (!isSvgFallback) {
          tryLoad(immediateFallback, null, false);
        } else {
          frameEl.classList.remove("loading");
        }
      };
      imgEl.src = url;
    };

    prefetchAllMissingPosters();
    resolvePosterEntry(card).then(entry => {
      if (entry && entry.thumb) {
        tryLoad(entry.thumb, entry.orig, false);
      } else {
        frameEl.classList.remove("loading");
      }
    });
  }

  // ---------- Card Ability Formatting & Card DOM Builder ----------
  const BOLT_SVG = `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;

  function abilityLabel(ab) {
    if (!ab) return "";
    if (ab.k === "tie") return "WINS TIES";
    if (ab.k === "boost") return `+${ab.v} ${STAT_LABELS[ab.s] || ""}`;
    if (ab.k === "steal") return "STEAL +6";
    if (ab.k === "shield") return "SHIELD";
    return "";
  }

  function abilityDescription(card) {
    const ab = card.ab;
    if (!ab) return "";
    if (ab.k === "tie") return "BAASHHA RULE: Automatically wins ties on any stat!";
    if (ab.k === "boost") return `POWER SURGE: Gains +${ab.v} ${STAT_LABELS[ab.s]} when ${STAT_LABELS[ab.s]} is chosen.`;
    if (ab.k === "steal") return "SWAG STEAL: Steals +6 from opponent's played stat (unless shielded).";
    if (ab.k === "shield") return "IRON SHIELD: Blocks opponent Boost and Steal abilities.";
    return "";
  }

  function cardInitials(title) {
    return title.replace(/[^A-Za-z0-9 ]/g, "").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "SR";
  }

  function buildCardElement(card, faceUp, chosenStat) {
    const el = document.createElement("div");
    el.className = `card r${card.rarity} g-${card.rank}${faceUp ? " f" : ""}`;

    const back = document.createElement("div");
    back.className = "face back";
    back.innerHTML = `<span>SUPERSTAR</span>`;

    const front = document.createElement("div");
    front.className = "face front";

    const rk = document.createElement("div");
    rk.className = `rk rk-${card.rank}`;
    rk.textContent = card.rank;
    front.appendChild(rk);

    const art = document.createElement("div");
    art.className = "art";
    const ph = document.createElement("div");
    ph.className = "ph";
    ph.textContent = cardInitials(card.title);
    const img = document.createElement("img");
    img.alt = card.title;
    art.appendChild(ph);
    art.appendChild(img);
    front.appendChild(art);

    const ttl = document.createElement("div");
    ttl.className = "ttl";
    ttl.textContent = card.title;
    front.appendChild(ttl);

    const tam = document.createElement("div");
    tam.className = "tam";
    const taName = (card.taWiki || "").replace(/\s*\(.*?\)\s*/g, "").trim();
    tam.textContent = [taName, card.year].filter(Boolean).join("  \u2022  ");
    front.appendChild(tam);

    const emb = document.createElement("div");
    emb.className = "emb" + (card.rarity === 4 ? " emb-shades" : " emb-star");
    emb.innerHTML = card.rarity === 4
      ? '<svg viewBox="0 0 48 20" aria-hidden="true"><path fill="currentColor" d="M2 3H21L19 12Q18 17 14 17H9Q5 17 4 12ZM46 3H27L29 12Q30 17 34 17H39Q43 17 44 12Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M21 6Q24 3.5 27 6"/></svg>'
      : '<span class="star"></span>';
    art.appendChild(emb);

    const rar = document.createElement("div");
    rar.className = "rar";
    rar.textContent = R[card.rarity].toUpperCase();
    front.appendChild(rar);

    if (card.ab) {
      const abl = document.createElement("div");
      abl.className = "abl";
      abl.innerHTML = `${BOLT_SVG}<span>${abilityLabel(card.ab)}</span>`;
      front.appendChild(abl);
    }

    STATS.forEach(st => {
      const row = document.createElement("div");
      row.className = "st" + (card[st] >= 85 ? " tier-hi" : card[st] >= 70 ? " tier-mid" : " tier-lo") + (chosenStat === st ? " sel" : "");
      row.dataset.s = st;
      row.style.setProperty("--v", `${Math.min(100, card[st])}%`);
      row.innerHTML = `<span>${STAT_LABELS[st]}</span><b>${card[st]}</b>`;
      front.appendChild(row);
    });

    el.appendChild(back);
    el.appendChild(front);

    bindCardPoster(art, img, card);
    return el;
  }

  // ---------- Screen Navigation & Home HUD ----------
  // ---------- Keep the screen awake during a match ----------
  let wakeLock = null;
  async function acquireWake() {
    try {
      if (!("wakeLock" in navigator) || wakeLock || document.hidden) return;
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } catch (_) { wakeLock = null; }
  }
  function releaseWake() {
    try { if (wakeLock) wakeLock.release(); } catch (_) {}
    wakeLock = null;
  }
  function syncWake() {
    if (curScr === "battle" || curScr === "lobby") acquireWake();
    else releaseWake();
  }

  let navDepth = 0;
  let navSkip = false;
  let curScr = "home";
  const NAV_SCREENS = ["home", "col", "ach", "end"];
  function navSync(id) {
    try {
      if (id === "home") {
        if (navDepth > 0) { navDepth = 0; navSkip = true; history.back(); }
      } else if (navDepth === 0) {
        history.pushState({ scr: id }, "");
        navDepth = 1;
      } else {
        history.replaceState({ scr: id }, "");
      }
    } catch (_) {}
  }
  function closeTopOverlay() {
    const ids = ["cardView", "pwaSheet", "chatDrawer", "settingsSheet", "howModal"];
    for (const id of ids) {
      const el = $(id);
      if (el && !el.hidden) { el.hidden = true; return true; }
    }
    return false;
  }
  window.addEventListener("popstate", () => {
    if (navSkip) { navSkip = false; return; }
    if (closeTopOverlay()) {
      try { history.pushState({ scr: curScr }, ""); navDepth = 1; } catch (_) {}
      return;
    }
    if (curScr === "battle" && match && !window.confirm(t("leaveConfirm"))) {
      try { history.pushState({ scr: curScr }, ""); navDepth = 1; } catch (_) {}
      return;
    }
    navDepth = 0;
    if (curScr === "battle" || curScr === "lobby") {
      clearTimeout(roundTimer);
      stopTurnTimer();
      match = null;
      cleanupMultiplayer();
    }
    if (curScr !== "home") showScreen("home");
  });

  const SCREENS = ["home", "lobby", "battle", "end", "col", "pack", "ach"];
  function showScreen(id) {
    SCREENS.forEach(s => {
      const el = $(s);
      if (el) el.hidden = s !== id;
    });
    const topUtil = document.querySelector(".top-utility");
    if (topUtil) topUtil.hidden = id === "battle";
    curScr = id;
    syncWake();
    const nav = $("botnav");
    if (nav) {
      nav.hidden = !NAV_SCREENS.includes(id);
      document.body.classList.toggle("has-nav", !nav.hidden);
      nav.querySelectorAll("button").forEach(b => {
        b.classList.toggle("on", b.getAttribute("data-nav") === (id === "end" ? "home" : id));
      });
    }
    navSync(id);
    if (id !== "battle") {
      stopTurnTimer();
      try { clearTimeout(roundTimer); } catch (_) {}
      try { clearPunchline(); } catch (_) {}
    }
    if (id !== "pack" && window.__pkT) {
      window.__pkT.forEach(clearTimeout);
      window.__pkT = [];
    }
    if (id !== "battle" && id !== "pack") {
      const fx = $("fx");
      if (fx) fx.innerHTML = "";
      document.body.classList.remove("shake");
    }
  }

  function applyTheme(theme) {
    let th = theme || "dark";
    if (th === "gold" && !isGoldUnlocked()) th = "dark";
    state.theme = th;
    document.body.classList.remove("theme-light", "theme-gold");
    if (th === "light") document.body.classList.add("theme-light");
    if (th === "gold") document.body.classList.add("theme-gold");
    saveState();
    syncSettingsUI();
  }

  function syncSettingsUI() {
    $("setLangEn")?.classList.toggle("on", state.lang === "en");
    $("setLangTa")?.classList.toggle("on", state.lang === "ta");
    $("setThemeDark")?.classList.toggle("on", state.theme === "dark");
    $("setThemeLight")?.classList.toggle("on", state.theme === "light");
    $("setThemeGold")?.classList.toggle("on", state.theme === "gold");
    const lockIc = $("goldLockIc");
    if (lockIc) lockIc.style.display = isGoldUnlocked() ? "none" : "inline";
    $("setSoundOn")?.classList.toggle("on", !!state.sound);
    $("setSoundOff")?.classList.toggle("on", !state.sound);
    $("bMute2")?.classList.toggle("is-muted", !state.sound);
  }

  function checkAchievements() {
    let newlyUnlocked = 0;
    ACHIEVEMENTS.forEach(a => {
      if (!state.achUnlocked.includes(a.id) && a.check(state)) {
        state.achUnlocked.push(a.id);
        newlyUnlocked++;
        showToast(`Achievement Unlocked: ${a.title}!`);
      }
    });
    if (newlyUnlocked) saveState();
  }

  function updateHomeStats() {
    const total = state.wins + state.losses;
    const rate = total ? Math.round((state.wins / total) * 100) : 0;
    const unlockedCount = state.unlocked.length;
    const totalCards = CARDS.length;

    if ($("careerRate")) $("careerRate").textContent = `${rate}% Win Rate`;
    if ($("cWins")) $("cWins").textContent = state.wins;
    if ($("cLoss")) $("cLoss").textContent = state.losses;
    if ($("cStreak")) $("cStreak").textContent = state.streak;
    if ($("cCards")) $("cCards").textContent = `${unlockedCount}/${totalCards}`;
    if ($("careerBar")) $("careerBar").style.width = `${Math.round((unlockedCount / totalCards) * 100)}%`;
    if ($("stats")) {
      $("stats").textContent = `Wins ${state.wins} · Losses ${state.losses} · Streak ${state.streak} · Cards ${unlockedCount}/${totalCards}`;
    }

    const packBtn = $("bPack");
    if (packBtn) {
      packBtn.hidden = state.packs <= 0;
      if ($("bPackTxt")) $("bPackTxt").textContent = `Open Pack (${state.packs})`;
    }
    syncSettingsUI();
  }

  // ---------- Collection Screen (Guaranteed Card Face Rendering) ----------
  let colFilter = "all";
  function renderCollection() {
    prefetchAllMissingPosters();
    const unlockedSet = new Set(state.unlocked);
    $("colT").textContent = `Collection (${unlockedSet.size}/${CARDS.length})`;

    const chipsEl = $("chips");
    chipsEl.innerHTML = "";
    const filters = [
      { id: "all", label: `All (${CARDS.length})` },
      { id: "owned", label: `Owned (${unlockedSet.size})` },
      { id: "4", label: "Superstar" },
      { id: "3", label: "Legendary" },
      { id: "2", label: "Epic" },
      { id: "1", label: "Rare" },
      { id: "0", label: "Common" }
    ];
    filters.forEach(f => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip" + (colFilter === f.id ? " on" : "");
      btn.textContent = f.label;
      btn.onclick = () => { sfx.click(); colFilter = f.id; renderCollection(); };
      chipsEl.appendChild(btn);
    });

    const grid = $("grid");
    grid.innerHTML = "";
    const list = CARDS.filter(c => {
      if (colFilter === "owned") return unlockedSet.has(c.id);
      if (["0", "1", "2", "3", "4"].includes(colFilter)) return String(c.rarity) === colFilter;
      return true;
    });

    list.forEach(card => {
      const owned = unlockedSet.has(card.id);
      const tile = document.createElement("div");
      if (!owned) {
        tile.className = `mini lock r${card.rarity} g-${card.rank}`;
        tile.innerHTML = `<b>?</b><span>${R[card.rarity].toUpperCase()}</span>`;
        grid.appendChild(tile);
        return;
      }
      tile.className = `mini real r${card.rarity} g-${card.rank}`;
      tile.appendChild(makeScaledCard(card));
      tile.onclick = () => { sfx.flip(); openCardViewer(card); };
      grid.appendChild(tile);
    });
  }

  // ---------- Real match card scaled into tiles (collection and packs) ----------
  const CARD_BASE_W = 150;
  const scaleObserver = (typeof ResizeObserver !== "undefined") ? new ResizeObserver(entries => {
    entries.forEach(en => {
      const w = en.contentRect.width;
      if (w > 0) en.target.style.setProperty("--s", String(w / CARD_BASE_W));
    });
  }) : null;
  function makeScaledCard(card) {
    const box = document.createElement("div");
    box.className = "sc";
    const inner = document.createElement("div");
    inner.className = "sc-in";
    const el = buildCardElement(card, true, null);
    el.style.setProperty("--cw", CARD_BASE_W + "px");
    inner.appendChild(el);
    box.appendChild(inner);
    if (scaleObserver) scaleObserver.observe(box);
    else box.style.setProperty("--s", "0.7");
    return box;
  }

  function openCardViewer(card) {
    const box = $("cardViewBox");
    box.innerHTML = "";
    box.appendChild(buildCardElement(card, true, null));
    const abEl = $("cardViewAb");
    if (card.ab) {
      abEl.innerHTML = `${BOLT_SVG}<span>${abilityDescription(card)}</span>`;
      abEl.hidden = false;
    } else {
      abEl.textContent = card.year ? `Released: ${card.year}` : "";
      abEl.hidden = !card.year;
    }
    $("cardView").hidden = false;
  }

  // ---------- Pack Opening Screen ----------
  function drawPackCards() {
    const unlockedSet = new Set(state.unlocked);
    const locked = CARDS.filter(c => !unlockedSet.has(c.id));
    const picks = [];

    for (let i = 0; i < 3; i++) {
      const pool = (locked.length > 0 && (i < 2 || Math.random() < 0.7)) ? locked : CARDS;
      const weighted = [];
      pool.forEach(c => {
        const w = c.rarity === 4 ? 2 : c.rarity === 3 ? 4 : c.rarity === 2 ? 7 : c.rarity === 1 ? 11 : 14;
        for (let k = 0; k < w; k++) weighted.push(c);
      });
      const chosen = weighted[Math.floor(Math.random() * weighted.length)] || CARDS[0];
      const idxInLocked = locked.findIndex(x => x.id === chosen.id);
      if (idxInLocked >= 0) locked.splice(idxInLocked, 1);
      picks.push(chosen);
    }
    return picks;
  }

  function openPackScreen() {
    if (state.packs <= 0) return;
    state.packs -= 1;
    state.packsOpened += 1;

    const cards = drawPackCards();
    const grid = $("packGrid");
    grid.innerHTML = "";
    let newCount = 0;

    cards.forEach((card, idx) => {
      const isNew = !state.unlocked.includes(card.id);
      if (isNew) {
        state.unlocked.push(card.id);
        newCount++;
      }
      const pk = document.createElement("div");
      pk.className = `pk r${card.rarity} g-${card.rank}`;
      const inn = document.createElement("div");
      inn.className = "pk-in";

      const back = document.createElement("div");
      back.className = "pk-b";
      back.textContent = "SUPERSTAR";

      const front = document.createElement("div");
      front.className = "pk-f real";

      const badge = document.createElement("span");
      badge.className = "new" + (isNew ? "" : " dup");
      badge.textContent = isNew ? "NEW!" : "OWNED";
      front.appendChild(badge);
      front.appendChild(makeScaledCard(card));

      inn.appendChild(back);
      inn.appendChild(front);
      pk.appendChild(inn);
      grid.appendChild(pk);

      pk.onclick = () => {
        if (!pk.classList.contains("rv")) {
          sfx.flip();
          pk.classList.add("rv");
          if (card.rarity >= 3) triggerSuperstarFX(card.rarity === 4);
        }
      };
      (window.__pkT = window.__pkT || []).push(setTimeout(() => {
        if (!pk.classList.contains("rv")) {
          sfx.flip();
          pk.classList.add("rv");
        }
      }, 350 + idx * 320));
    });

    $("packInfo").textContent = newCount > 0
      ? `Unlocked ${newCount} new film${newCount > 1 ? "s" : ""}! (${state.unlocked.length}/${CARDS.length})`
      : `Collection: ${state.unlocked.length}/${CARDS.length} films`;
    $("bPackAgain").hidden = state.packs <= 0;
    if (state.packs > 0) $("bPackAgain").textContent = `Open Next Pack (${state.packs})`;

    checkAchievements();
    saveState();
    updateHomeStats();
    showScreen("pack");
  }

  // ---------- Achievements Screen ----------
  function renderAchievements() {
    checkAchievements();
    const list = $("achList");
    list.innerHTML = "";
    $("achT").textContent = `Achievements (${state.achUnlocked.length}/${ACHIEVEMENTS.length})`;

    const trophySvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`;
    const checkSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"/></svg>`;

    ACHIEVEMENTS.forEach(a => {
      const done = state.achUnlocked.includes(a.id);
      const row = document.createElement("div");
      row.className = "ach-row " + (done ? "done" : "locked");
      row.innerHTML = `
        <div class="ic">${trophySvg}</div>
        <div class="tx"><b>${a.title}</b><span>${a.desc}</span></div>
        ${done ? `<div class="chk">${checkSvg}</div>` : ""}
      `;
      list.appendChild(row);
    });
  }

  // ---------- Chat System ----------
  const QUICK_PHRASES = [
    "Naan oru thadava sonna!",
    "En vazhi thani vazhi!",
    "Kanna, panni dhaan kootama varum!",
    "Superstar da!",
    "Good game!",
    "Mass card!"
  ];
  const AI_REPLIES = [
    "Singam single-ah dhaan varum!",
    "Magizhchi!",
    "Khatarnak move!",
    "Kabali da!",
    "Vaa thalaiva!"
  ];
  const chatHistory = [];
  const chatBubbleTimers = { opp: null, me: null };

  function setChatDrawerOpen(isOpen) {
    const drawer = $("chatDrawer");
    if (!drawer) return;
    drawer.hidden = !isOpen;
    if (isOpen) {
      const dot = document.querySelector(".chat-dot");
      if (dot) dot.hidden = true;
      renderChatLog();
      setTimeout(() => $("chatIn")?.focus(), 40);
    }
  }

  function pushChatMessage(senderName, text, isMe, senderId) {
    const cleanName = String(senderName || (isMe ? getPlayerName() : "Player")).slice(0, 16);
    const cleanText = String(text || "").slice(0, 80);
    if (!cleanText) return;

    chatHistory.push({ senderName: cleanName, text: cleanText, isMe: !!isMe, senderId: senderId || "" });
    if (chatHistory.length > 40) chatHistory.shift();
    renderChatLog();

    const bubble = $(isMe ? "chatMe" : "chatOpp");
    if (bubble) {
      bubble.innerHTML = isMe
        ? `<div class="cb-txt"></div>`
        : `<div class="cb-who"></div><div class="cb-txt"></div>`;
      if (!isMe) bubble.querySelector(".cb-who").textContent = cleanName;
      bubble.querySelector(".cb-txt").textContent = cleanText;
      bubble.hidden = false;
      bubble.classList.remove("pop");
      void bubble.offsetWidth;
      bubble.classList.add("pop");
      clearTimeout(chatBubbleTimers[isMe ? "me" : "opp"]);
      chatBubbleTimers[isMe ? "me" : "opp"] = setTimeout(() => { bubble.hidden = true; }, 3400);
    }

    if (!isMe && (!$("chatDrawer") || $("chatDrawer").hidden)) {
      const dot = document.querySelector(".chat-dot");
      if (dot) dot.hidden = false;
    }
  }

  function renderChatLog() {
    const log = $("chatLog");
    if (!log) return;
    if (!chatHistory.length) {
      log.innerHTML = `<div class="cl-empty">Send a Rajini punchline!</div>`;
      return;
    }
    log.innerHTML = "";
    chatHistory.forEach(m => {
      const row = document.createElement("div");
      row.className = "cl-row " + (m.isMe ? "me" : "opp");
      row.innerHTML = `<span class="cl-name"></span><span class="cl-msg"></span>`;
      row.querySelector(".cl-name").textContent = m.senderName;
      row.querySelector(".cl-msg").textContent = m.text;
      log.appendChild(row);
    });
    log.scrollTop = log.scrollHeight;
  }

  function initChatPhrases() {
    const box = $("chatPhrases");
    if (!box) return;
    box.innerHTML = "";
    QUICK_PHRASES.forEach(p => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cp";
      b.textContent = p;
      b.onclick = () => sendChat(p);
      box.appendChild(b);
    });
  }

  function sendChat(rawText) {
    const msg = String(rawText || "").trim().slice(0, 80);
    if (!msg) return;
    const myName = getPlayerName();
    const myId = (mp.active && mp.peer && mp.peer.id) ? mp.peer.id : "me";
    pushChatMessage(myName, msg, true, myId);

    if (mp.active) {
      const payload = { type: "chat", name: myName, text: msg, senderId: myId };
      if (mp.isHost) {
        mpBroadcast(payload);
      } else {
        mpSendToHost(payload);
      }
    } else if (match) {
      const opp = match.players.find(p => !p.isMe);
      if (opp) {
        setTimeout(() => {
          if (!match) return;
          const reply = AI_REPLIES[Math.floor(Math.random() * AI_REPLIES.length)];
          pushChatMessage(opp.name, reply, false, opp.id);
        }, 700);
      }
    }
  }

  // ---------- Live Turn Countdown Timer ----------
  let turnTimerInterval = null;
  let turnDeadline = 0;

  function stopTurnTimer() {
    if (turnTimerInterval) {
      clearInterval(turnTimerInterval);
      turnTimerInterval = null;
    }
    turnDeadline = 0;
    const badge = $("turnTimer");
    if (badge) {
      badge.hidden = true;
      badge.classList.remove("urgent");
    }
  }

  function tickTurnTimer() {
    const badge = $("turnTimer");
    if (!match || match.resolving || !turnDeadline) {
      stopTurnTimer();
      return;
    }
    const remMs = Math.max(0, turnDeadline - Date.now());
    const remSec = Math.ceil(remMs / 1000);
    if (badge) {
      badge.hidden = false;
      badge.textContent = `${remSec}s`;
      badge.classList.toggle("urgent", remSec <= 5);
    }

    if (remMs <= 0) {
      stopTurnTimer();
      const activePlayer = match.players[match.turnIdx];
      if (!activePlayer || !activePlayer.isMe) return;
      const myCard = activePlayer.hand[match.round];
      if (!myCard) return;
      let bestStat = STATS[0];
      let bestVal = -1;
      STATS.forEach(s => {
        const val = myCard[s] + (myCard.ab?.k === "boost" && myCard.ab.s === s ? myCard.ab.v : 0);
        if (val > bestVal) { bestVal = val; bestStat = s; }
      });
      selectStat(bestStat, activePlayer.id);
    }
  }

  function startTurnTimer(seconds) {
    stopTurnTimer();
    const dur = (seconds || TURN_SECONDS) * 1000;
    turnDeadline = Date.now() + dur;
    tickTurnTimer();
    turnTimerInterval = setInterval(tickTurnTimer, 250);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      try { if (audioCtx && audioCtx.state === "running") audioCtx.suspend(); } catch (_) {}
    } else {
      try { if (audioCtx && audioCtx.state === "suspended" && state.sound) audioCtx.resume(); } catch (_) {}
      syncWake();
      if (match && !match.resolving && turnDeadline > 0) tickTurnTimer();
    }
  });

  // ---------- Battle Engine (2P & 4P, Offline AI + PeerJS Online) ----------
  let selectedPlayerCount = 2;
  let selectedTeams = false;
  let myTeamSel = 0;
  const TEAM_KEYS = ["teamGold", "teamBlue"];
  const teamName = i => t(TEAM_KEYS[i] || "teamGold");
  let match = null;
  let roundTimer = null;

  function getPlayerName() {
    const v = ($("name")?.value || state.name || "").trim();
    return v || "Thalaivar";
  }

  function buildDeckForPlayers(playerCount, rounds) {
    const needed = playerCount * rounds;
    const pool = [...CARDS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const deck = [];
    while (deck.length < needed) {
      deck.push(...pool);
    }
    return deck.slice(0, needed);
  }

  function evaluateRound(players, roundIdx, stat) {
    const entries = players.map((p, idx) => {
      const card = p.hand[roundIdx];
      return { idx, player: p, card, baseVal: card[stat], finalVal: card[stat], notes: [], hasShield: card.ab?.k === "shield" };
    });

    entries.forEach(e => {
      const ab = e.card.ab;
      if (!ab) return;
      if (ab.k === "boost" && ab.s === stat) {
        const oppShield = entries.length === 2 && entries.some(o => o.idx !== e.idx && o.hasShield);
        if (oppShield) {
          e.notes.push(`${e.card.title} boost blocked by SHIELD!`);
        } else {
          e.finalVal += ab.v;
          e.notes.push(`${e.card.title} +${ab.v} ${STAT_LABELS[stat]}!`);
          if (e.player.isMe) state.abilitiesUsed += 1;
        }
      } else if (ab.k === "steal") {
        const targets = entries.filter(o => o.idx !== e.idx && !o.hasShield && !(e.player.team !== undefined && o.player.team === e.player.team)).sort((a, b) => b.finalVal - a.finalVal);
        if (targets.length) {
          const tEntry = targets[0];
          const stolen = Math.min(6, tEntry.finalVal);
          tEntry.finalVal -= stolen;
          e.finalVal += stolen;
          e.notes.push(`${e.card.title} stole +${stolen} from ${tEntry.player.name}!`);
          if (e.player.isMe) state.abilitiesUsed += 1;
        } else {
          e.notes.push(`${e.card.title} steal blocked by SHIELD!`);
        }
      }
    });

    const maxVal = Math.max(...entries.map(e => e.finalVal));
    const top = entries.filter(e => e.finalVal === maxVal);

    if (top.length === 1) {
      return { winnerIdx: top[0].idx, entries, tieUsed: false };
    }

    const tieBreakers = top.filter(e => e.card.ab?.k === "tie");
    if (tieBreakers.length === 1) {
      const tb = tieBreakers[0];
      tb.notes.push(`${tb.card.title} WINS THE TIE!`);
      if (tb.player.isMe) {
        state.abilitiesUsed += 1;
        state.baashhaTies += 1;
      }
      return { winnerIdx: tb.idx, entries, tieUsed: true };
    }

    return { winnerIdx: -1, entries, tieUsed: false };
  }

  function startLocalMatch() {
    clearTimeout(roundTimer);
    stopTurnTimer();
    const pCount = selectedPlayerCount;
    const rounds = parseInt($("modeSel")?.value || "10", 10) || 10;
    const myName = getPlayerName();
    state.name = myName;
    saveState();

    const deck = buildDeckForPlayers(pCount, rounds);
    const botNames = ["Kabali Bot", "Baashha Bot", "Jailer Bot"];
    const teams = selectedTeams && pCount === 4;
    const players = [{ id: "me", name: myName, isMe: true, isBot: false, score: 0, hand: deck.slice(0, rounds) }];

    for (let i = 1; i < pCount; i++) {
      players.push({
        id: `bot-${i}`,
        name: botNames[i - 1] || `Rival ${i}`,
        isMe: false,
        isBot: true,
        score: 0,
        hand: deck.slice(i * rounds, (i + 1) * rounds)
      });
    }
    if (teams) {
      // seats: me, opponent, partner (opposite), opponent
      const mine = myTeamSel;
      players[0].team = mine;
      players[1].team = 1 - mine;
      players[2].team = mine;
      players[2].name = "Muthu Bot";
      players[3].team = 1 - mine;
    }

    match = {
      isOnline: false,
      isHost: true,
      pCount,
      rounds,
      round: 0,
      turnIdx: 0,
      tiePot: 0,
      resolving: false,
      chosenStat: null,
      lastWinnerIdx: -1,
      difficulty: (state.diff === "easy" || state.diff === "thalaivar") ? state.diff : "normal",
      betsLeft: 2,
      botBetsLeft: 2,
      betArmed: false,
      botBetNow: false,
      betMult: 1,
      teams,
      players
    };

    renderBattleScreen();
    showScreen("battle");
    beginRound();
  }

  function teamTotals() {
    const tot = [0, 0];
    match.players.forEach(p => { if (p.team === 0 || p.team === 1) tot[p.team] += p.score; });
    return tot;
  }

  function renderBattleScreen() {
    if (!match) return;
    const is4P = match.pCount === 4;
    $("arena").classList.toggle("mode-4p", is4P);
    $("scoreboard").hidden = is4P;
    $("scoreboard4").hidden = !is4P;

    const myIdx = match.players.findIndex(p => p.isMe);
    const me = match.players[myIdx];

    if (!is4P) {
      const opp = match.players[1 - myIdx];
      $("meLbl").textContent = me.name.toUpperCase();
      $("oppLbl").textContent = opp.name.toUpperCase();
      $("scMe").textContent = me.score;
      $("scOpp").textContent = opp.score;
    } else {
      const sb4 = $("scoreboard4");
      sb4.innerHTML = "";
      if (match.teams) {
        const tot = teamTotals();
        const myT = me.team;
        [0, 1].forEach(ti => {
          const chip = document.createElement("span");
          const turnTeam = match.players[match.turnIdx] && match.players[match.turnIdx].team === ti;
          chip.className = "sb4-item tmchip tm" + ti + (ti === myT ? " me" : "") + (turnTeam ? " turn" : "");
          chip.innerHTML = `${teamName(ti)}${ti === myT ? " \u2605" : ""} <b>${tot[ti]}</b>`;
          sb4.appendChild(chip);
        });
      } else
      match.players.forEach((p, idx) => {
        const chip = document.createElement("span");
        chip.className = "sb4-item" + (p.isMe ? " me" : "") + (match.turnIdx === idx ? " turn" : "");
        chip.innerHTML = `${esc(p.name.slice(0, 7))} <b>${p.score}</b>`;
        sb4.appendChild(chip);
      });
    }

    $("rd").textContent = `${Math.min(match.round + 1, match.rounds)} / ${match.rounds}`;
  }

  function renderBattleCards(revealAll, chosenStat, winnerIdx) {
    if (!match) return;
    const myIdx = match.players.findIndex(p => p.isMe);
    const me = match.players[myIdx];
    const myCard = me.hand[match.round];

    const mineSlot = $("mine");
    mineSlot.className = "slot" + (winnerIdx >= 0 ? (winnerIdx === myIdx ? " win" : " lose") : "");
    mineSlot.innerHTML = "";
    mineSlot.appendChild(buildCardElement(myCard, true, chosenStat));

    const oppsZone = $("opps");
    oppsZone.innerHTML = "";

    if (match.pCount === 2) {
      const oppIdx = 1 - myIdx;
      const oppCard = match.players[oppIdx].hand[match.round];
      const oppSlot = document.createElement("div");
      oppSlot.id = "opp";
      oppSlot.className = "slot" + (winnerIdx >= 0 ? (winnerIdx === oppIdx ? " win" : " lose") : "");
      oppSlot.appendChild(buildCardElement(oppCard, revealAll, chosenStat));
      oppsZone.appendChild(oppSlot);
    } else {
      match.players.forEach((p, idx) => {
        if (idx === myIdx) return;
        const seat = document.createElement("div");
        seat.className = "opp4-seat" +
          (!revealAll && match.turnIdx === idx ? " active-turn" : "") +
          (winnerIdx === idx ? " round-win" : "");
        seat.innerHTML = `<div class="opp4-head"><span class="opp4-name"></span><span class="opp4-pts">${p.score}</span></div>`;
        seat.querySelector(".opp4-name").textContent = (match.teams && p.team === me.team ? "\u2605 " : "") + p.name;
        if (match.teams) seat.classList.add("tm" + p.team, p.team === me.team ? "mate" : "foe");

        const slot = document.createElement("div");
        slot.className = "slot" + (winnerIdx >= 0 ? (winnerIdx === idx ? " win" : " lose") : "");
        slot.appendChild(buildCardElement(p.hand[match.round], revealAll, chosenStat));
        seat.appendChild(slot);
        oppsZone.appendChild(seat);
      });
    }
  }

  function setStatButtonsEnabled(enabled) {
    const row = document.querySelector(".row3");
    if (row) row.classList.toggle("active-turn", enabled);
    document.querySelectorAll(".row3 button").forEach(b => { b.disabled = !enabled; });
  }

  // ---------- Difficulty, double-stakes bet and punch lines ----------
  function statPct(stat, val) {
    let n = 0;
    CARDS.forEach(c => { if (c[stat] <= val) n += 1; });
    return n / CARDS.length;
  }
  function botChoice(card, diff) {
    const val = s => card[s] + (card.ab && card.ab.k === "boost" && card.ab.s === s ? card.ab.v : 0);
    if (diff === "easy" && Math.random() < 0.6) {
      const s = STATS[Math.floor(Math.random() * STATS.length)];
      return { stat: s, pct: statPct(s, val(s)) };
    }
    let best = STATS[0], bestScore = -1, bestPct = 0;
    STATS.forEach(s => {
      const pct = statPct(s, val(s));
      const score = diff === "thalaivar" ? pct : val(s);
      if (score > bestScore) { bestScore = score; best = s; bestPct = pct; }
    });
    return { stat: best, pct: bestPct };
  }

  function updateBetBtn() {
    const b = $("betBtn");
    if (!b) return;
    const active = match && !match.isOnline && !match.resolving && match.betsLeft > 0 &&
      match.players[match.turnIdx] && match.players[match.turnIdx].isMe;
    b.hidden = !active;
    if (!active) return;
    b.classList.toggle("on", !!match.betArmed);
    b.textContent = t(match.betArmed ? "betBtnOn" : "betBtn", { n: match.betsLeft });
  }

  let punchTimer = null;
  function clearPunchline() {
    clearTimeout(punchTimer);
    const old = $("punchline");
    if (old) old.remove();
  }
  function showPunchline(card) {
    if (!card) return;
    const line = PUNCH_LINES[card.title] || (card.rarity >= 3 ? PUNCH_FALLBACK : null);
    if (!line) return;
    clearPunchline();
    const el = document.createElement("div");
    el.id = "punchline";
    const main = document.createElement("div");
    main.className = "pl-main";
    main.textContent = window.__lang === "ta" ? line.ta : line.en;
    const sub = document.createElement("div");
    sub.className = "pl-sub";
    sub.textContent = card.title;
    el.appendChild(main);
    el.appendChild(sub);
    document.body.appendChild(el);
    punchTimer = setTimeout(clearPunchline, 2000);
  }

  function beginRound() {
    if (!match) return;
    clearTimeout(roundTimer);
    stopTurnTimer();
    if (match.round >= match.rounds) {
      finishMatch();
      return;
    }
    match.resolving = false;
    match.chosenStat = null;
    match.lastWinnerIdx = -1;
    match.betArmed = false;
    match.botBetNow = false;
    match.betMult = 1;
    clearPunchline();

    renderBattleScreen();
    renderBattleCards(false, null, -1);

    $("banner").textContent = "";
    $("banner").className = "";
    $("abnote").textContent = "";
    $("tie").textContent = match.tiePot > 0 ? t("tiePot", { n: match.tiePot }) : "";

    const activePlayer = match.players[match.turnIdx];
    const isMyTurn = !!(activePlayer && activePlayer.isMe);

    $("hint").textContent = isMyTurn ? t("yourTurn") : t("oppTurn", { name: activePlayer.name.toUpperCase() });
    $("hint").classList.toggle("your-turn", isMyTurn);
    setStatButtonsEnabled(isMyTurn);
    updateBetBtn();
    startTurnTimer(TURN_SECONDS);

    if (!match.isOnline && activePlayer.isBot) {
      roundTimer = setTimeout(() => {
        if (!match || match.resolving) return;
        const c = activePlayer.hand[match.round];
        const pick = botChoice(c, match.difficulty || "normal");
        if (match.difficulty === "thalaivar" && match.botBetsLeft > 0 && pick.pct >= 0.8) {
          match.botBetNow = true;
        }
        selectStat(pick.stat, activePlayer.id);
      }, 1100);
    }
  }

  function selectStat(stat, actorId) {
    if (!match || match.resolving) return;
    const activePlayer = match.players[match.turnIdx];
    if (!activePlayer) return;
    if (actorId && activePlayer.id !== actorId) return;

    if (match.isOnline && !match.isHost) {
      setStatButtonsEnabled(false);
      stopTurnTimer();
      mpSendToHost({ type: "pick", stat });
      return;
    }

    match.resolving = true;
    match.chosenStat = stat;
    setStatButtonsEnabled(false);
    stopTurnTimer();
    sfx.flip();

    const outcome = evaluateRound(match.players, match.round, stat);
    let mult = 1;
    if (!match.isOnline) {
      if (activePlayer.isMe && match.betArmed && match.betsLeft > 0) { mult = 2; match.betsLeft -= 1; }
      else if (activePlayer.isBot && match.botBetNow && match.botBetsLeft > 0) { mult = 2; match.botBetsLeft -= 1; }
    }
    match.betArmed = false;
    match.botBetNow = false;
    match.betMult = mult;
    updateBetBtn();
    const pointsAtStake = (1 + match.tiePot) * mult;
    let nextTiePot = 0;
    let nextTurnIdx = match.turnIdx;

    if (outcome.winnerIdx >= 0) {
      match.players[outcome.winnerIdx].score += pointsAtStake;
      nextTurnIdx = outcome.winnerIdx;
      const winPlayer = match.players[outcome.winnerIdx];
      const winCard = winPlayer.hand[match.round];
      if (winPlayer.isMe && winCard.rarity === 4) {
        state.superstarRoundWins += 1;
      }
    } else {
      nextTiePot = pointsAtStake;
    }

    if (match.isOnline && match.isHost) {
      mpBroadcast({
        type: "resolve",
        stat,
        winnerIdx: outcome.winnerIdx,
        scores: match.players.map(p => p.score),
        tiePot: nextTiePot,
        nextTurnIdx,
        notes: outcome.entries.flatMap(e => e.notes)
      });
    }

    applyRoundResolution(stat, outcome.winnerIdx, nextTiePot, nextTurnIdx, outcome.entries.flatMap(e => e.notes));
  }

  function applyRoundResolution(stat, winnerIdx, nextTiePot, nextTurnIdx, notes) {
    if (!match) return;
    clearTimeout(roundTimer);
    stopTurnTimer();
    match.resolving = true;
    match.chosenStat = stat;
    match.tiePot = nextTiePot;
    match.lastWinnerIdx = winnerIdx;

    renderBattleScreen();
    renderBattleCards(true, stat, winnerIdx);

    const myIdx = match.players.findIndex(p => p.isMe);
    const banner = $("banner");
    if (winnerIdx === -1) {
      banner.textContent = t("roundDraw");
      banner.className = "show T";
      sfx.tie();
    } else if (winnerIdx === myIdx) {
      banner.textContent = t("youWinRound");
      banner.className = "show W";
      sfx.win();
      const myCard = match.players[myIdx].hand[match.round];
      if (myCard.rarity >= 3) triggerSuperstarFX(myCard.rarity === 4);
    } else {
      banner.textContent = t("roundWin", { name: match.players[winnerIdx].name.toUpperCase() });
      banner.className = "show L";
      sfx.lose();
    }

    if (notes && notes.length) {
      $("abnote").textContent = notes[0];
      sfx.ability();
    } else {
      $("abnote").textContent = "";
    }
    if (match.betMult === 2) {
      const bn = t("betNote");
      $("abnote").textContent = $("abnote").textContent ? bn + "  \u2022  " + $("abnote").textContent : bn;
    }
    if (winnerIdx >= 0 && match.players[winnerIdx]) showPunchline(match.players[winnerIdx].hand[match.round]);
    $("tie").textContent = nextTiePot > 0 ? t("tiePot", { n: nextTiePot }) : "";

    saveState();
    roundTimer = setTimeout(() => {
      if (!match) return;
      match.round += 1;
      match.turnIdx = nextTurnIdx;
      beginRound();
    }, 2150);
  }

  function finishMatch() {
    clearTimeout(roundTimer);
    stopTurnTimer();
    if (!match) return;
    const sorted = [...match.players].sort((a, b) => b.score - a.score);
    const topScore = sorted[0].score;
    let winners = sorted.filter(p => p.score === topScore);
    const me = match.players.find(p => p.isMe);
    let iWon = winners.some(w => w.isMe) && winners.length === 1;
    let isDraw = winners.some(w => w.isMe) && winners.length > 1;
    let teamTot = null;
    if (match.teams) {
      teamTot = teamTotals();
      iWon = teamTot[me.team] > teamTot[1 - me.team];
      isDraw = teamTot[0] === teamTot[1];
    }

    const eTitle = $("eTitle");
    if (iWon) {
      eTitle.textContent = t("victory");
      eTitle.className = "W";
      state.wins += 1;
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      if (match.pCount === 4) state.wins4p += 1;
      state.packs += 1;
      sfx.victory();
      triggerSuperstarFX(true);
    } else if (isDraw) {
      eTitle.textContent = t("draw");
      eTitle.className = "D";
      sfx.tie();
    } else {
      eTitle.textContent = t("defeat");
      eTitle.className = "L";
      state.losses += 1;
      state.streak = 0;
      sfx.lose();
    }

    if (match.teams) {
      const wrap = document.createElement("div");
      wrap.className = "standings";
      const head = document.createElement("div");
      head.style.cssText = "font-size:1.25rem;font-weight:800;margin:4px 0 8px";
      head.textContent = `${teamName(me.team)} ${teamTot[me.team]} \u2014 ${teamTot[1 - me.team]} ${teamName(1 - me.team)}`;
      wrap.appendChild(head);
      [me.team, 1 - me.team].forEach(ti => {
        match.players.filter(p => p.team === ti).forEach(p => {
          const row = document.createElement("div");
          row.className = "st-row tm" + ti;
          row.innerHTML = `<span class="st-pos">${ti === me.team ? "\u2605" : ""}</span><span class="st-nm"></span><span class="st-pts">${p.score} pts</span>`;
          row.querySelector(".st-nm").textContent = `${p.name} (${teamName(ti)})`;
          wrap.appendChild(row);
        });
      });
      $("eInfo").innerHTML = "";
      $("eInfo").appendChild(wrap);
    } else if (match.pCount === 2) {
      const opp = match.players.find(p => !p.isMe);
      $("eInfo").innerHTML = `<div style="font-size:1.35rem;font-weight:800;margin:4px 0">${esc(me.name)} ${me.score} — ${opp.score} ${esc(opp.name)}</div>`;
    } else {
      const table = document.createElement("div");
      table.className = "standings";
      sorted.forEach((p, idx) => {
        const row = document.createElement("div");
        row.className = "st-row" + (idx === 0 ? " first" : "");
        row.innerHTML = `<span class="st-pos">${idx + 1}</span><span class="st-nm"></span><span class="st-pts">${p.score} pts</span>`;
        row.querySelector(".st-nm").textContent = p.name;
        table.appendChild(row);
      });
      $("eInfo").innerHTML = "";
      $("eInfo").appendChild(table);
    }

    $("eExtra").textContent = iWon
      ? `Win Streak: ${state.streak} · +1 Card Pack Earned!`
      : `Career Record: ${state.wins}W - ${state.losses}L`;

    const ePack = $("ePack");
    ePack.hidden = state.packs <= 0;
    if (state.packs > 0) ePack.textContent = `Pack Earned (${state.packs}) — Open Now`;

    $("eWait").textContent = "";
    checkAchievements();
    saveState();
    updateHomeStats();
    showScreen("end");
  }

  // ---------- PeerJS Online Multiplayer ----------
  const PEER_PREFIX = "superstar-rajini-v24-";
  const mp = {
    active: false,
    isHost: false,
    code: "",
    peer: null,
    hostConn: null,
    conns: [],
    slots: []
  };

  function randomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function cleanupMultiplayer() {
    mp.active = false;
    mp.isHost = false;
    mp.code = "";
    mp.conns.forEach(c => { try { c.close(); } catch (_) {} });
    mp.conns = [];
    if (mp.hostConn) { try { mp.hostConn.close(); } catch (_) {} mp.hostConn = null; }
    if (mp.peer) { try { mp.peer.destroy(); } catch (_) {} mp.peer = null; }
    $("net").hidden = true;
  }

  function renderLobby() {
    $("code").textContent = mp.code || "----";
    const maxSeats = selectedPlayerCount;
    for (let i = 0; i < 4; i++) {
      const row = $(`p${i + 1}`);
      if (!row) continue;
      if (i >= maxSeats) {
        row.hidden = true;
        continue;
      }
      row.hidden = false;
      const slot = mp.slots[i];
      if (slot && slot.name) {
        row.innerHTML = `<span class="dot on"></span><span></span><span class="role">${i === 0 ? "HOST" : "READY"}</span>`;
        row.querySelector("span:nth-child(2)").textContent = slot.name;
        if (selectedTeams) {
          const tm = slot.team === 1 ? 1 : 0;
          const pill = document.createElement("span");
          pill.className = "tm-pill tm" + tm;
          pill.textContent = teamName(tm);
          row.insertBefore(pill, row.querySelector(".role"));
        }
      } else {
        row.innerHTML = `<span class="dot"></span><span class="muted">Waiting for player...</span><span class="role">${maxSeats === 4 && i >= 2 ? "OPEN / BOT" : "OPEN"}</span>`;
      }
    }

    const bTeam = $("bTeam");
    if (bTeam) bTeam.hidden = !(selectedTeams && mySlot());
    const joinedCount = mp.slots.filter(s => s && s.name).length;
    const hasPeerLink = !!(mp.hostConn && mp.hostConn.open) || mp.conns.some(c => c && c.open);
    $("bChatLobby").disabled = !(joinedCount >= 2 || hasPeerLink);

    if (mp.isHost) {
      $("start").disabled = joinedCount < 2;
      $("lh").textContent = joinedCount < 2
        ? "Share the 4-letter code with your friend to start."
        : (maxSeats === 4 && joinedCount < 4
          ? `${joinedCount}/4 joined — empty seats will be filled with Bots.`
          : "All players ready! Tap Start Match.");
    } else {
      $("start").disabled = true;
      $("lh").textContent = "Waiting for host to start the match...";
    }
  }

  function lobbyBroadcast() {
    mpBroadcast({
      type: "lobby",
      pCount: selectedPlayerCount,
      teams: selectedTeams,
      slots: mp.slots.map(s => ({ id: s.id, name: s.name, team: s.team }))
    });
  }

  function humansInTeam(ti) {
    return mp.slots.filter(s => s && s.name && (s.team === 1 ? 1 : 0) === ti).length;
  }

  function mySlot() {
    if (mp.isHost) return mp.slots[0];
    const id = mp.peer && mp.peer.id;
    return mp.slots.find(s => s.id === id);
  }

  function mpBroadcast(payload) {
    mp.conns.forEach(c => {
      if (c && c.open) {
        try { c.send(payload); } catch (_) {}
      }
    });
  }

  function mpSendToHost(payload) {
    if (mp.hostConn && mp.hostConn.open) {
      try { mp.hostConn.send(payload); } catch (_) {}
    }
  }

  function createOnlineRoom() {
    if (typeof Peer === "undefined") {
      $("err").textContent = "Online multiplayer library unavailable offline.";
      return;
    }
    cleanupMultiplayer();
    $("err").textContent = "";
    const myName = getPlayerName();
    state.name = myName;
    saveState();

    const code = randomCode();
    mp.active = true;
    mp.isHost = true;
    mp.code = code;
    mp.slots = [{ id: "host", name: myName, conn: null, isBot: false, team: selectedTeams ? myTeamSel : 0 }];

    showScreen("lobby");
    renderLobby();

    const peer = new Peer(PEER_PREFIX + code);
    mp.peer = peer;

    peer.on("error", err => {
      $("err").textContent = `Room error: ${err.type || "connection failed"}`;
      cleanupMultiplayer();
      showScreen("home");
    });

    peer.on("connection", conn => {
      conn.on("open", () => {
        if (mp.slots.length >= selectedPlayerCount) {
          conn.send({ type: "full" });
          setTimeout(() => conn.close(), 200);
          return;
        }
        mp.conns.push(conn);
        renderLobby();
      });

      conn.on("data", data => {
        if (!data || typeof data !== "object") return;
        if (data.type === "hello") {
          const existing = mp.slots.find(s => s.id === conn.peer);
          const cleanName = String(data.name || `Player ${mp.slots.length + 1}`).slice(0, 14);
          if (existing) {
            existing.name = cleanName;
          } else {
            mp.slots.push({ id: conn.peer, name: cleanName, conn, isBot: false, team: humansInTeam(0) <= humansInTeam(1) ? 0 : 1 });
          }
          renderLobby();
          lobbyBroadcast();
        } else if (data.type === "team" && !match) {
          const slot = mp.slots.find(s => s.id === conn.peer);
          const want = data.team === 1 ? 1 : 0;
          if (slot && selectedTeams && humansInTeam(want) < 2) {
            slot.team = want;
            renderLobby();
            lobbyBroadcast();
          }
        } else if (data.type === "pick" && match && match.isHost) {
          const senderSlot = match.players.find(p => p.id === conn.peer);
          if (senderSlot) selectStat(data.stat, senderSlot.id);
        } else if (data.type === "chat") {
          const senderId = data.senderId || conn.peer;
          const senderName = data.name || (mp.slots.find(s => s.id === conn.peer)?.name) || "Friend";
          pushChatMessage(senderName, data.text, false, senderId);
          mp.conns.forEach(other => {
            if (other !== conn && other.open) {
              try { other.send({ type: "chat", name: senderName, text: data.text, senderId }); } catch (_) {}
            }
          });
        } else if (data.type === "rematch") {
          $("eWait").textContent = `${data.name} wants a rematch!`;
        }
      });

      conn.on("close", () => {
        mp.conns = mp.conns.filter(c => c !== conn);
        mp.slots = mp.slots.filter(s => s.conn !== conn);
        renderLobby();
        lobbyBroadcast();
        if (match) {
          $("net").innerHTML = `Opponent disconnected <button type="button" id="netHome">Home</button>`;
          $("net").hidden = false;
          $("netHome").onclick = () => { cleanupMultiplayer(); showScreen("home"); };
        }
      });
    });
  }

  function joinOnlineRoom(rawCode) {
    const code = String(rawCode || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code.length !== 4) {
      $("err").textContent = "Enter a 4-character room code.";
      return;
    }
    if (typeof Peer === "undefined") {
      $("err").textContent = "Online multiplayer library unavailable offline.";
      return;
    }
    cleanupMultiplayer();
    $("err").textContent = "";
    const myName = getPlayerName();
    state.name = myName;
    saveState();

    mp.active = true;
    mp.isHost = false;
    mp.code = code;
    mp.slots = [];
    showScreen("lobby");
    renderLobby();

    const peer = new Peer();
    mp.peer = peer;

    peer.on("error", err => {
      $("err").textContent = `Could not join room ${code} (${err.type || "offline"}).`;
      cleanupMultiplayer();
      showScreen("home");
    });

    peer.on("open", () => {
      const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
      mp.hostConn = conn;

      conn.on("open", () => {
        conn.send({ type: "hello", name: myName });
        renderLobby();
      });

      conn.on("data", data => {
        if (!data || typeof data !== "object") return;
        if (data.type === "full") {
          $("err").textContent = "Room is already full.";
          cleanupMultiplayer();
          showScreen("home");
        } else if (data.type === "lobby") {
          selectedPlayerCount = data.pCount || 2;
          selectedTeams = !!data.teams;
          mp.slots = data.slots || [];
          renderLobby();
        } else if (data.type === "start") {
          const myPeerId = mp.peer.id;
          match = {
            isOnline: true,
            isHost: false,
            pCount: data.pCount,
            rounds: data.rounds,
            round: 0,
            turnIdx: 0,
            tiePot: 0,
            resolving: false,
            chosenStat: null,
            lastWinnerIdx: -1,
            teams: !!data.teams,
            players: data.players.map(p => ({
              id: p.id,
              name: p.name,
              team: p.team,
              isMe: p.id === myPeerId,
              isBot: !!p.isBot,
              score: 0,
              hand: p.handIds.map(id => CARDS[CARD_IDX[id]])
            }))
          };
          renderBattleScreen();
          showScreen("battle");
          beginRound();
        } else if (data.type === "resolve" && match) {
          data.scores.forEach((sc, idx) => { if (match.players[idx]) match.players[idx].score = sc; });
          applyRoundResolution(data.stat, data.winnerIdx, data.tiePot, data.nextTurnIdx, data.notes);
        } else if (data.type === "chat") {
          const myId = mp.peer && mp.peer.id;
          if (data.senderId && myId && data.senderId === myId) return;
          pushChatMessage(data.name || "Friend", data.text, false, data.senderId || "");
        }
      });

      conn.on("close", () => {
        if (match) {
          $("net").innerHTML = `Host disconnected <button type="button" id="netHome">Home</button>`;
          $("net").hidden = false;
          $("netHome").onclick = () => { cleanupMultiplayer(); showScreen("home"); };
        } else {
          cleanupMultiplayer();
          showScreen("home");
        }
      });
    });
  }

  function startOnlineHostMatch() {
    if (!mp.active || !mp.isHost) return;
    const pCount = selectedPlayerCount;
    const rounds = parseInt($("modeSel")?.value || "10", 10) || 10;
    const deck = buildDeckForPlayers(pCount, rounds);
    const botNames = ["Kabali Bot", "Baashha Bot", "Jailer Bot"];

    const teams = selectedTeams && pCount === 4;
    const players = [];
    if (teams) {
      const humans = [[], []];
      mp.slots.forEach(s => { if (s && s.name) humans[s.team === 1 ? 1 : 0].push(s); });
      if (humans[0].length > 2 || humans[1].length > 2) {
        $("lh").textContent = t("teamsFull");
        return;
      }
      const hostTeam = mp.slots[0].team === 1 ? 1 : 0;
      const roster = ti => {
        const list = humans[ti].slice();
        if (ti === hostTeam) list.sort((a, b) => (a.id === "host" ? -1 : 0) - (b.id === "host" ? -1 : 0));
        while (list.length < 2) list.push(null);
        return list;
      };
      const mine = roster(hostTeam), theirs = roster(1 - hostTeam);
      const seatOrder = [[mine[0], hostTeam], [theirs[0], 1 - hostTeam], [mine[1], hostTeam], [theirs[1], 1 - hostTeam]];
      const botTeamNames = ["Muthu Bot", "Kabali Bot", "Baashha Bot", "Jailer Bot"];
      seatOrder.forEach(([slot, ti], i) => {
        const hand = deck.slice(i * rounds, (i + 1) * rounds);
        if (slot) players.push({ id: slot.id, name: slot.name, isMe: slot.id === "host", isBot: false, score: 0, team: ti, hand });
        else players.push({ id: `bot-${i}`, name: i === 2 ? "Muthu Bot" : (botTeamNames[i] || `Bot ${i}`), isMe: false, isBot: true, score: 0, team: ti, hand });
      });
    }
    for (let i = 0; i < (teams ? 0 : pCount); i++) {
      const slot = mp.slots[i];
      const hand = deck.slice(i * rounds, (i + 1) * rounds);
      if (slot) {
        players.push({ id: slot.id, name: slot.name, isMe: i === 0, isBot: false, score: 0, hand });
      } else {
        players.push({ id: `bot-${i}`, name: botNames[i - 1] || `Bot ${i}`, isMe: false, isBot: true, score: 0, hand });
      }
    }

    match = {
      isOnline: true,
      isHost: true,
      pCount,
      rounds,
      round: 0,
      turnIdx: 0,
      tiePot: 0,
      resolving: false,
      chosenStat: null,
      lastWinnerIdx: -1,
      teams,
      players
    };

    mpBroadcast({
      type: "start",
      pCount,
      rounds,
      teams,
      players: players.map(p => ({ id: p.id, name: p.name, isBot: p.isBot, team: p.team, handIds: p.hand.map(c => c.id) }))
    });

    renderBattleScreen();
    showScreen("battle");
    beginRound();
  }

  // ---------- PWA Install & Cache Refresh ----------
  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function openPwaSheet() {
    const checks = $("pwaChecks");
    const isHttps = location.protocol === "https:" || location.hostname === "localhost";
    const hasSw = "serviceWorker" in navigator;
    checks.innerHTML = `
      <div class="chk-row"><span>Secure HTTPS</span><span class="${isHttps ? "chk-ok" : "chk-bad"}">${isHttps ? "Ready" : "HTTPS Required"}</span></div>
      <div class="chk-row"><span>Offline Service Worker</span><span class="${hasSw ? "chk-ok" : "chk-warn"}">${hasSw ? "Supported" : "Unavailable"}</span></div>
      <div class="chk-row"><span>Install Mode</span><span class="${isStandalone() ? "chk-ok" : "chk-warn"}">${isStandalone() ? "Installed" : "Browser"}</span></div>
    `;

    const steps = $("pwaSteps");
    if (isStandalone()) {
      steps.innerHTML = `<p>Superstar is already installed on your home screen!</p>`;
    } else if (isIOS()) {
      steps.innerHTML = `
        <div class="ios-guide">
          <div class="ios-step"><div class="ios-badge">1</div><div>Tap the <b>Share</b> button in Safari's toolbar.</div></div>
          <div class="ios-step"><div class="ios-badge">2</div><div>Scroll down and tap <b>Add to Home Screen</b>.</div></div>
          <div class="ios-step"><div class="ios-badge">3</div><div>Tap <b>Add</b> in the top-right corner to launch full-screen.</div></div>
        </div>
      `;
    } else {
      steps.innerHTML = `<p>Tap your browser menu (<b>⋮</b>) and choose <b>Install App</b> or <b>Add to Home Screen</b>.</p>`;
    }

    $("pwaCopyLink").hidden = false;
    $("pwaSheet").hidden = false;
  }

  async function refreshAppCache() {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.unregister()));
      }
      localStorage.removeItem(POSTER_CACHE_KEY);
    } catch (_) {}
    location.reload();
  }

  // ---------- Wire All Event Listeners ----------
  function bindEvents() {
    if ($("name")) {
      $("name").value = state.name;
      $("name").addEventListener("input", () => {
        state.name = $("name").value.trim();
        saveState();
      });
    }

    const setMode = (count, teams) => {
      selectedPlayerCount = count;
      selectedTeams = teams;
      $("pCount2")?.classList.toggle("on", count === 2);
      $("pCount4")?.classList.toggle("on", count === 4 && !teams);
      $("pCountT")?.classList.toggle("on", teams);
      const tp = $("teamPick");
      if (tp) tp.hidden = !teams;
    };
    $("pCount2")?.addEventListener("click", () => { sfx.click(); setMode(2, false); });
    $("pCount4")?.addEventListener("click", () => { sfx.click(); setMode(4, false); });
    $("pCountT")?.addEventListener("click", () => { sfx.click(); setMode(4, true); });
    const pickTeam = ti => {
      myTeamSel = ti;
      $("tmGold")?.classList.toggle("on", ti === 0);
      $("tmBlue")?.classList.toggle("on", ti === 1);
    };
    $("tmGold")?.addEventListener("click", () => { sfx.click(); pickTeam(0); });
    $("tmBlue")?.addEventListener("click", () => { sfx.click(); pickTeam(1); });
    $("bTeam")?.addEventListener("click", () => {
      sfx.click();
      const me = mySlot();
      if (!me) return;
      const want = me.team === 1 ? 0 : 1;
      if (humansInTeam(want) >= 2) { $("lh").textContent = t("teamsFull"); return; }
      if (mp.isHost) { me.team = want; renderLobby(); lobbyBroadcast(); }
      else mpSendToHost({ type: "team", team: want });
    });

    document.querySelectorAll("#botnav button").forEach(b => {
      b.addEventListener("click", () => {
        sfx.click();
        const k = b.getAttribute("data-nav");
        if (k === "home") { if (curScr !== "home") $("bBack1")?.click(); }
        else if (k === "col") $("bCol")?.click();
        else if (k === "ach") $("bAch")?.click();
        else if (k === "set") $("bSettings")?.click();
      });
    });

    $("bSolo")?.addEventListener("click", () => { sfx.click(); startLocalMatch(); });
    $("bCreate")?.addEventListener("click", () => { sfx.click(); createOnlineRoom(); });
    $("bJoin")?.addEventListener("click", () => { sfx.click(); joinOnlineRoom($("jc")?.value); });
    $("jc")?.addEventListener("keydown", e => { if (e.key === "Enter") joinOnlineRoom($("jc").value); });

    $("bCopy")?.addEventListener("click", async () => {
      sfx.click();
      const shareUrl = `${location.origin}${location.pathname}?room=${mp.code}`;
      const shareText = `Join my SUPERSTAR Rajini Card Battle! Room Code: ${mp.code}\n${shareUrl}`;
      try {
        if (navigator.share) {
          await navigator.share({ title: "SUPERSTAR — Rajini Card Battle", text: shareText, url: shareUrl });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(shareText);
          showToast(`Room code ${mp.code} copied!`);
        }
      } catch (_) {
        showToast(`Room Code: ${mp.code}`);
      }
    });

    const diffSel = $("diffSel");
    if (diffSel) {
      diffSel.value = state.diff || "normal";
      diffSel.addEventListener("change", () => { state.diff = diffSel.value; saveState(); });
    }
    $("betBtn")?.addEventListener("click", () => {
      if (!match || match.isOnline || match.resolving || !(match.betsLeft > 0)) return;
      sfx.click();
      match.betArmed = !match.betArmed;
      updateBetBtn();
    });

    $("start")?.addEventListener("click", () => { sfx.click(); startOnlineHostMatch(); });
    $("bLeave1")?.addEventListener("click", () => { sfx.click(); cleanupMultiplayer(); showScreen("home"); });
    $("bLeave2")?.addEventListener("click", () => {
      sfx.click();
      clearTimeout(roundTimer);
      stopTurnTimer();
      match = null;
      cleanupMultiplayer();
      showScreen("home");
    });

    document.querySelectorAll(".row3 button").forEach(btn => {
      btn.addEventListener("click", () => {
        const stat = btn.getAttribute("data-s");
        const me = match && match.players.find(p => p.isMe);
        if (stat && me) selectStat(stat, me.id);
      });
    });

    $("ePack")?.addEventListener("click", () => { sfx.click(); openPackScreen(); });
    $("bPack")?.addEventListener("click", () => { sfx.click(); openPackScreen(); });
    $("bPackAgain")?.addEventListener("click", () => { sfx.click(); openPackScreen(); });
    $("bPackDone")?.addEventListener("click", () => { sfx.click(); updateHomeStats(); showScreen("home"); });

    $("bRe")?.addEventListener("click", () => {
      sfx.click();
      if (mp.active) {
        if (mp.isHost) {
          startOnlineHostMatch();
        } else {
          mpSendToHost({ type: "rematch", name: getPlayerName() });
          $("eWait").textContent = "Rematch requested — waiting for host...";
        }
      } else {
        startLocalMatch();
      }
    });

    $("bShare")?.addEventListener("click", async () => {
      sfx.click();
      const txt = `SUPERSTAR — Rajini Card Battle! Career: ${state.wins}W - ${state.losses}L · Streak: ${state.streak} · Collection: ${state.unlocked.length}/${CARDS.length} films!`;
      try {
        if (navigator.share) await navigator.share({ title: "SUPERSTAR — Rajini Card Battle", text: txt, url: location.href });
        else if (navigator.clipboard) { await navigator.clipboard.writeText(txt); showToast("Result copied to clipboard!"); }
      } catch (_) {}
    });

    $("bHome")?.addEventListener("click", () => {
      sfx.click();
      match = null;
      cleanupMultiplayer();
      updateHomeStats();
      showScreen("home");
    });

    $("bCol")?.addEventListener("click", () => { sfx.click(); renderCollection(); showScreen("col"); });
    $("bBack1")?.addEventListener("click", () => { sfx.click(); showScreen("home"); });
    $("bAch")?.addEventListener("click", () => { sfx.click(); renderAchievements(); showScreen("ach"); });
    $("bBack3")?.addEventListener("click", () => { sfx.click(); showScreen("home"); });

    $("bHow")?.addEventListener("click", () => { sfx.click(); $("howModal").hidden = false; });
    $("bHowBattle")?.addEventListener("click", () => { sfx.click(); $("howModal").hidden = false; });
    $("bBack2")?.addEventListener("click", () => { sfx.click(); $("howModal").hidden = true; });
    $("howModal")?.addEventListener("click", e => { if (e.target === $("howModal")) $("howModal").hidden = true; });

    $("bSettings")?.addEventListener("click", () => { sfx.click(); syncSettingsUI(); $("settingsSheet").hidden = false; });
    $("bSettingsBattle")?.addEventListener("click", () => { sfx.click(); syncSettingsUI(); $("settingsSheet").hidden = false; });
    $("settingsClose")?.addEventListener("click", () => { sfx.click(); $("settingsSheet").hidden = true; });
    $("settingsSheet")?.addEventListener("click", e => { if (e.target === $("settingsSheet")) $("settingsSheet").hidden = true; });

    $("setLangEn")?.addEventListener("click", () => {
      sfx.click();
      state.lang = "en";
      saveState();
      applyI18n("en");
      syncSettingsUI();
    });
    $("setLangTa")?.addEventListener("click", () => {
      sfx.click();
      state.lang = "ta";
      saveState();
      applyI18n("ta");
      syncSettingsUI();
    });

    $("setThemeDark")?.addEventListener("click", () => { sfx.click(); applyTheme("dark"); });
    $("setThemeLight")?.addEventListener("click", () => { sfx.click(); applyTheme("light"); });
    $("setThemeGold")?.addEventListener("click", () => {
      sfx.click();
      if (!isGoldUnlocked()) {
        showToast("Win 3 matches or unlock 15 films to unlock Thalaivar Gold!");
        return;
      }
      applyTheme("gold");
    });

    $("setSoundOn")?.addEventListener("click", () => { state.sound = true; saveState(); sfx.click(); syncSettingsUI(); });
    $("setSoundOff")?.addEventListener("click", () => { state.sound = false; saveState(); syncSettingsUI(); });
    $("bMute2")?.addEventListener("click", () => {
      state.sound = !state.sound;
      saveState();
      if (state.sound) sfx.click();
      syncSettingsUI();
    });

    $("setResetCache")?.addEventListener("click", () => { sfx.click(); refreshAppCache(); });

    $("cardViewClose")?.addEventListener("click", () => { sfx.click(); $("cardView").hidden = true; });
    $("cardView")?.addEventListener("click", e => { if (e.target === $("cardView")) $("cardView").hidden = true; });

    $("bChatBattle")?.addEventListener("click", () => { sfx.click(); setChatDrawerOpen(true); });
    $("bChatLobby")?.addEventListener("click", () => { sfx.click(); setChatDrawerOpen(true); });
    $("chatClose")?.addEventListener("click", () => { sfx.click(); setChatDrawerOpen(false); });
    $("chatDrawer")?.addEventListener("click", e => { if (e.target === $("chatDrawer")) setChatDrawerOpen(false); });
    $("chatForm")?.addEventListener("submit", e => {
      e.preventDefault();
      const inp = $("chatIn");
      if (!inp) return;
      sendChat(inp.value);
      inp.value = "";
    });

    if (!isStandalone() && $("bInstall")) {
      $("bInstall").hidden = false;
    }
    window.__onBipReady = () => {
      if (!isStandalone() && $("bInstall")) $("bInstall").hidden = false;
    };
    $("bInstall")?.addEventListener("click", async () => {
      sfx.click();
      if (window.__bip) {
        try {
          window.__bip.prompt();
          await window.__bip.userChoice;
          window.__bip = null;
          $("bInstall").hidden = true;
          return;
        } catch (_) {}
      }
      openPwaSheet();
    });
    $("pwaClose")?.addEventListener("click", () => { sfx.click(); $("pwaSheet").hidden = true; });
    $("pwaSheet")?.addEventListener("click", e => { if (e.target === $("pwaSheet")) $("pwaSheet").hidden = true; });
    $("pwaCopyLink")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        showToast("App link copied!");
      } catch (_) {}
    });
    $("pwaReset")?.addEventListener("click", () => refreshAppCache());
  }

  // ---------- Bootstrap ----------
  applyI18n(state.lang);
  applyTheme(state.theme);
  initChatPhrases();
  bindEvents();
  checkAchievements();
  updateHomeStats();
  prefetchAllMissingPosters();

  try {
    const params = new URLSearchParams(location.search);
    const roomParam = params.get("room");
    if (roomParam && $("jc")) {
      $("jc").value = roomParam.toUpperCase().slice(0, 4);
    }
  } catch (_) {}
})();
