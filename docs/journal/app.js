(() => {
  'use strict';

  const DATA = window.ORIHON_DATA;
  const $ = (s) => document.querySelector(s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 860px), (max-aspect-ratio: 1/1)');

  const params = new URLSearchParams(location.search);
  let lang = Object.hasOwn(DATA.editions, params.get('lang')) ? params.get('lang') : 'zh-Hans';

  function notifySite(type) {
    // Local file previews have opaque origins. The host checks the sender.
    parent.postMessage({ type, lang }, location.protocol === 'file:' ? '*' : location.origin);
  }
  function returnToSite() {
    if (parent === window) location.href = '../index.html?lang=' + lang;
    else notifySite('journal-close');
  }
  $('#back-to-site').addEventListener('click', returnToSite);

  let activeIdx = -1;
  let openNoteIdx = [0, 0, 0, 0];
  let sleepPosture = 'curl';
  let isResting = false;

  const orihon = $('#orihon');
  const folds = [...document.querySelectorAll('.fold')];
  const spines = [...document.querySelectorAll('.fold-spine')];

  const SLEEP_GLYPHS = {
    curl: '<circle cx="9" cy="6" r="4.3"/><path d="M5.5 8.5c2 1.8 5.5 1.8 7 0"/>',
    side: '<path d="M2 8.5c3-4 10-4 14 0M4 9.5h10"/>',
    stretch: '<path d="M2 9.2c4-1 8-3 14 0M2 9.2c2-3 4.5-3 6.5-1"/>',
    loaf: '<path d="M3 9.5h12c0-4-2.5-6-6-6s-6 2-6 6z"/>'
  };

  // ============================================================
  // High-Frame-Rate KINTO-Graded Sprite Sheets (Panels 02, 03, 04)
  // ============================================================
  const SPRITES = {
    // Panel 02 sleep <-> wake smooth transition sheets & limestone backdrop
    p2Stone:    { src: 'assets/plate-02-stone.jpg' },
    p2CurlWake: { src: 'assets/p2-curl-wake.webp?v=omni72', w: 368, h: 368, cols: 9, frames: 72 },
    p2Side:     { src: 'assets/p2-side.webp',      w: 480, h: 240, cols: 8, frames: 64 },
    p2Stretch:  { src: 'assets/p2-stretch.webp',   w: 480, h: 240, cols: 8, frames: 64 },
    p2Loaf:     { src: 'assets/p2-loaf.webp',      w: 480, h: 240, cols: 8, frames: 64 },

    // Panel 03 super-sampled 72-frame KINTO film-graded portrait sprites
    p3Blink: { src: 'assets/p3-blink.webp', w: 292, h: 386, cols: 9, frames: 72, fps: 42, ax: 147, ay: 377 },
    p3Tilt:  { src: 'assets/p3-tilt.webp',  w: 324, h: 396, cols: 9, frames: 72, fps: 46, ax: 147, ay: 387 },
    p3Wave:  { src: 'assets/p3-wave.webp',  w: 336, h: 394, cols: 9, frames: 72, fps: 45, ax: 148, ay: 385 },
    p3Itch:  { src: 'assets/p3-itch.webp',  w: 412, h: 396, cols: 9, frames: 72, fps: 42, ax: 270, ay: 387 },

    // Panel 04 52-54fps pixel-locked window-cognition & turnaround sprites
    p4Sit:     { src: 'assets/p4-sit.webp',     w: 192, h: 208, cols: 8,  frames: 40, fps: 36, ax: 93,  ay: 203 },
    p4Wave:    { src: 'assets/p4-wave.webp',    w: 192, h: 208, cols: 10, frames: 60, fps: 46, ax: 93,  ay: 203 },
    p4Rise:    { src: 'assets/p4-rise.webp',    w: 352, h: 208, cols: 8,  frames: 46, fps: 54, ax: 173, ay: 203 },
    p4Settle:  { src: 'assets/p4-settle.webp',  w: 352, h: 208, cols: 8,  frames: 46, fps: 54, ax: 173, ay: 203 },
    p4Turn:    { src: 'assets/p4-turn.webp',    w: 352, h: 208, cols: 9,  frames: 43, fps: 54, ax: 173, ay: 202 },
    p4Walk:    { src: 'assets/p4-walk.webp',    w: 352, h: 224, cols: 8,  frames: 32, fps: 36, ax: 173, ay: 218 },
    p4Look:    { src: 'assets/p4-look.webp',    w: 352, h: 208, cols: 9,  frames: 45, fps: 48, ax: 173, ay: 202 },
    p4Step:    { src: 'assets/p4-step.webp',    w: 640, h: 360, cols: 8,  frames: 61, fps: 45, ax: 185, ay: 342, dx: 260, rise: 60,   t0: 38, t1: 47 },
    p4Hop:     { src: 'assets/p4-hop.webp',     w: 640, h: 360, cols: 8,  frames: 61, fps: 44, ax: 185, ay: 342, dx: 260, rise: 104,  t0: 32, t1: 42 },
    p4Press:   { src: 'assets/p4-press.webp',   w: 640, h: 360, cols: 9,  frames: 83, fps: 44, ax: 181, ay: 342, dx: 280, rise: 168,  t0: 46, t1: 68 },
    p4Descend: { src: 'assets/p4-descend.webp', w: 384, h: 320, cols: 9,  frames: 65, fps: 44, ax: 185, ay: 150, dx: 0,   rise: -164, t0: 25, t1: 40 }
  };

  const imgCache = new Map();
  const readyImg = new Map();
  function loadSprite(key) {
    if (!imgCache.has(key)) {
      const im = new Image();
      im.decoding = 'async';
      im.src = SPRITES[key].src;
      const p = im.decode().then(() => {
        readyImg.set(key, im);
      }).catch(() => {
        // Allow a later visit to retry a failed request.
        imgCache.delete(key);
      });
      imgCache.set(key, p);
    }
    return imgCache.get(key);
  }

  function loadFold(idx) {
    const keys = Object.keys(SPRITES).filter(key => key.startsWith('p' + (idx + 1)));
    return Promise.all(keys.map(loadSprite));
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function smooth01(t) { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); }
  function smoother01(t) { const c = clamp(t, 0, 1); return c * c * c * (c * (c * 6 - 15) + 10); }

  // Constant cruise walk curve (only accelerates/decelerates in first/last 18% so paws never skate)
  function walkEase(t) {
    const c = clamp(t, 0, 1);
    const r = 0.18;
    const d = c < r ? (0.5 * c * c) / r : c > 1 - r ? 1 - r - (0.5 * (1 - c) * (1 - c)) / r : c - 0.5 * r;
    return d / (1 - r);
  }

  // Deterministic spread width calculation: NEVER reads mid-transition .fold DOM widths!
  function measureSpread() {
    if (mobile.matches) return;
    const totalW = orihon.clientWidth || innerWidth;
    const spineW = clamp(68, totalW * 0.064, 94);
    const w = Math.max(640, totalW - spineW * 3);
    document.documentElement.style.setProperty('--spread-w', `${Math.round(w)}px`);
  }

  function renderUI() {
    const ed = DATA.editions[lang];
    document.documentElement.dataset.lang = lang;
    document.documentElement.lang = lang === 'zh-Hans' ? 'zh-CN' : lang === 'zh-Hant' ? 'zh-TW' : lang;
    document.title = `DeskMew · ${ed.title}`;

    $('#back-to-site').setAttribute('aria-label', ed.close + ' · ' + ed.title);
    orihon.setAttribute('aria-label', ed.title);
    $('#page-title').textContent = ed.title;
    $('#notes-label').textContent = ed.notesBtn;
    $('#lang-code').textContent = ed.code;
    $('#lang-trigger').setAttribute('aria-label', ed.langAria);
    $('#notes-heading').textContent = ed.notesHeading;
    $('#btn-close-notes').setAttribute('aria-label', ed.close);
    $('#lift-badge').textContent = ed.liftBadge;
    $('#menubar-text').textContent = isResting ? ed.menubarRest : ed.menubarName;

    document.querySelectorAll('.lang-menu button').forEach((b) => {
      b.setAttribute('aria-checked', String(b.dataset.setLang === lang));
    });

    folds.forEach((fold, idx) => {
      const entry = ed.entries[idx];
      fold.querySelector('[data-short]').textContent = entry.short;
      fold.querySelector('h2').textContent = entry.headline;
      // A translator can mark a phrase to keep together when there is room.
      const [start, phrase] = entry.lead.split('\n');
      const lead = fold.querySelector('.prose-lead');
      lead.textContent = start;
      if (phrase) {
        const tail = document.createElement('span');
        tail.className = 'phrase';
        tail.textContent = phrase;
        lead.appendChild(tail);
      }
      renderMarginalia(fold, idx, entry.items);
    });

    const sleepModesEl = $('#sleep-modes');
    sleepModesEl.replaceChildren(
      ...ed.sleepModes.map((m) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(m.id === sleepPosture));
        btn.innerHTML = `<svg viewBox="0 0 18 12" aria-hidden="true">${SLEEP_GLYPHS[m.id]}</svg><span>${m.label}</span>`;
        btn.addEventListener('click', () => setSleepPosture(m.id));
        return btn;
      })
    );

    const pMenu = $('#plate-menu');
    pMenu.querySelector('[data-p3="tilt"]').textContent = ed.menuItems.tilt;
    pMenu.querySelector('[data-p3="wave"]').textContent = ed.menuItems.wave;
    pMenu.querySelector('[data-p3="itch"]').textContent = ed.menuItems.itch;
    pMenu.querySelector('[data-p3="rest"]').textContent = isResting ? ed.menuItems.wake : ed.menuItems.rest;
    $('#rest-badge').textContent = ed.restingHint;
    $('#rest-badge').hidden = !isResting;

    updateSleepMeterText();
    updateDeltaUI();
    renderNotesDrawer(ed);
  }

  function renderMarginalia(fold, fIdx, items) {
    const container = fold.querySelector('.marginalia');
    container.replaceChildren(
      ...items.map((item, i) => {
        const wrap = document.createElement('div');
        wrap.className = 'marg-item';
        const isOpen = openNoteIdx[fIdx] === i;
        wrap.dataset.open = String(isOpen);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'marg-trigger';
        btn.setAttribute('aria-expanded', String(isOpen));
        btn.innerHTML = `<span class="marg-num">0${i + 1}</span><span>${item.label}</span><i class="marg-sign" aria-hidden="true"></i>`;

        btn.addEventListener('click', () => {
          const next = openNoteIdx[fIdx] === i ? -1 : i;
          openNoteIdx[fIdx] = next;
          syncMarginaliaState(fold, fIdx);
          if (next !== -1) demonstrateItem(fIdx, item.id);
        });

        const body = document.createElement('div');
        body.className = 'marg-body';
        const inner = document.createElement('div');
        inner.className = 'marg-inner';
        const p = document.createElement('p');
        p.textContent = item.detail;
        inner.appendChild(p);
        body.appendChild(inner);

        wrap.append(btn, body);
        return wrap;
      })
    );
  }

  function syncMarginaliaState(fold, fIdx) {
    fold.querySelectorAll('.marg-item').forEach((el, i) => {
      const open = openNoteIdx[fIdx] === i;
      el.dataset.open = String(open);
      el.querySelector('.marg-trigger').setAttribute('aria-expanded', String(open));
    });
  }

  function demonstrateItem(fIdx, id) {
    if (fIdx === 0) {
      if (id === 'follow') {
        const r = fx0.getBoundingClientRect();
        pointer0.active = true;
        pointer0.x = r.width * 0.72;
        pointer0.y = r.height * 0.34;
      } else if (id === 'lift') {
        plate0.classList.add('is-lifted');
        $('#lift-badge').hidden = false;
        setTimeout(endLift0, 1400);
      }
    } else if (fIdx === 1) {
      if (id === 'postures') {
        const order = ['curl', 'side', 'stretch', 'loaf'];
        setSleepPosture(order[(order.indexOf(sleepPosture) + 1) % order.length]);
      } else if (id === 'wake') {
        triggerSleepWake();
      }
    } else if (fIdx === 2) {
      if (id === 'tilt') playP3Clip('p3Tilt', true);
      else if (id === 'wave') playP3Clip('p3Wave', false);
      else if (id === 'rest') toggleP3Rest();
    } else if (fIdx === 3) {
      if (id === 'height') {
        const target = p4State.perch === 'a' ? 'b' : 'a';
        if (target === 'b') {
          winState.bTop = winState.bTop < 36 ? 52 : 30;
        } else {
          winState.aTop = winState.aTop > 48 ? 31 : 54;
        }
        applyWinPositions();
        startP4Crossing(target, false);
      } else if (id === 'tap') {
        startP4Tap(p4State.perch);
      }
    }
  }

  function renderNotesDrawer(ed) {
    const list = $('#drawer-list');
    const items = [];
    for (let i = DATA.versions.length - 1; i >= 0; i--) {
      const art = document.createElement('article');
      art.className = 'drawer-item';
      const meta = document.createElement('div');
      meta.className = 'drawer-item-meta';
      const b = document.createElement('b');
      b.textContent = DATA.versions[i];
      const date = document.createElement('time');
      date.textContent = DATA.dates[i];
      meta.append(b, date);
      const h3 = document.createElement('h3');
      h3.textContent = ed.entries[i].headline;
      art.append(meta, h3);
      ed.entries[i].notes.forEach((txt) => {
        const p = document.createElement('p');
        p.textContent = txt;
        art.append(p);
      });
      items.push(art);
    }
    list.replaceChildren(...items);
  }

  let demo4Played = false;
  // Paint the seated cat before revealing the spread. Other clips load in parallel.
  async function prepareEntry(idx) {
    if (parent === window) return;
    if (idx === 3) {
      await Promise.allSettled([loadSprite('p4Sit'), $('.threshold-stone').decode(), document.fonts.ready]);
      ensureCanvasesSized();
      drawP4(performance.now());
    }
    notifySite('journal-ready');
  }

  function openFold(idx) {
    if (idx < 0 || idx > 3 || idx === activeIdx) return;
    const entering = activeIdx === -1;
    $('#plate-menu').hidden = true;
    activeIdx = idx;
    const loaded = loadFold(idx);
    folds.forEach((f, i) => {
      const open = i === idx;
      f.setAttribute('aria-expanded', String(open));
      f.querySelector('.fold-spread').inert = !open;
      spines[i].setAttribute('aria-selected', String(open));
    });
    const spread = folds[idx].querySelector('.fold-spread');
    spread.setAttribute('aria-busy', 'true');
    spread.inert = true;
    loaded.then(() => {
      spread.removeAttribute('aria-busy');
      if (activeIdx !== idx) return;
      spread.inert = false;
      if (reduced.matches) tick(performance.now());
    });
    // Sync canvas backing size without ever mutating --spread-w during transition
    requestAnimationFrame(ensureCanvasesSized);
    const settled = (entering ? prepareEntry(idx) : Promise.resolve())
      .then(() => new Promise(resolve => setTimeout(resolve, 760)));
    Promise.all([loaded, settled]).then(() => {
      ensureCanvasesSized();
      if (idx === 3 && activeIdx === idx && !demo4Played && !reduced.matches) {
        demo4Played = true;
        if (!winState.dragging && p4State.mode === 'idle') startP4Crossing('b', false);
      }
    });
  }

  spines.forEach((spine, idx) => {
    spine.addEventListener('click', () => openFold(idx));
  });

  // ============================================================
  // Desktop Trackpad Two-Finger Horizontal Swipe + Keyboard + Touch
  // ============================================================
  let wheelAcc = 0;
  let wheelLocked = false;
  let wheelLockDir = 0;
  let wheelLockAt = 0;
  let wheelLastAt = 0;
  let wheelPrevAbs = 0;

  window.addEventListener('wheel', (e) => {
    if ($('#notes-dialog').open || e.ctrlKey) return;
    const ax = Math.abs(e.deltaX);
    const ay = Math.abs(e.deltaY);
    if (ax < 2 || ax <= ay * 1.12) return;

    e.preventDefault();
    const now = performance.now();
    if (now - wheelLastAt > 145) {
      wheelAcc = 0;
      wheelLocked = false;
      wheelPrevAbs = 0;
    }
    wheelLastAt = now;

    const dir = Math.sign(e.deltaX);
    if (wheelLocked) {
      if (dir !== 0 && dir !== wheelLockDir && ax > 5) {
        wheelLocked = false;
        wheelAcc = 0;
      } else if (now - wheelLockAt > 430 && ax > wheelPrevAbs * 1.55 && ax > 16) {
        wheelLocked = false;
        wheelAcc = 0;
      } else {
        wheelPrevAbs = ax;
        return;
      }
    }

    wheelPrevAbs = ax;
    wheelAcc += e.deltaX;
    if (Math.abs(wheelAcc) >= 36) {
      const step = wheelAcc > 0 ? 1 : -1;
      openFold(activeIdx + step);
      wheelLocked = true;
      wheelLockDir = step;
      wheelLockAt = now;
      wheelAcc = 0;
    }
  }, { passive: false });

  let touchSwipe = null;
  orihon.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || e.target.closest('.win-sheet')) return;
    touchSwipe = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() };
  }, { passive: true });
  orihon.addEventListener('touchend', (e) => {
    if (!touchSwipe || !e.changedTouches.length) return;
    const dx = touchSwipe.x - e.changedTouches[0].clientX;
    const dy = touchSwipe.y - e.changedTouches[0].clientY;
    const dt = performance.now() - touchSwipe.t;
    touchSwipe = null;
    if (dt < 550 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      openFold(activeIdx + (dx > 0 ? 1 : -1));
    }
  }, { passive: true });

  document.addEventListener('keydown', (e) => {
    if ($('#notes-dialog').open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      openFold(Math.min(3, activeIdx + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      openFold(Math.max(0, activeIdx - 1));
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (!langMenu.hidden) {
        langMenu.hidden = true;
        langTrigger.setAttribute('aria-expanded', 'false');
        langTrigger.focus();
      } else if (!$('#plate-menu').hidden) {
        $('#plate-menu').hidden = true;
      } else {
        returnToSite();
      }
    }
  });

  // Language Menu & Release Notes Drawer
  const langTrigger = $('#lang-trigger');
  const langMenu = $('#lang-menu');
  langTrigger.addEventListener('click', () => {
    const open = langMenu.hidden;
    langMenu.hidden = !open;
    langTrigger.setAttribute('aria-expanded', String(open));
  });
  langMenu.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-set-lang]');
    if (!btn) return;
    lang = btn.dataset.setLang;
    notifySite('journal-lang');
    langMenu.hidden = true;
    langTrigger.setAttribute('aria-expanded', 'false');
    renderUI();
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#lang-picker')) {
      langMenu.hidden = true;
      langTrigger.setAttribute('aria-expanded', 'false');
    }
    if (!e.target.closest('#plate-menu') && !e.target.closest('#menubar-pill')) {
      $('#plate-menu').hidden = true;
    }
  });

  const dialog = $('#notes-dialog');
  $('#btn-notes').addEventListener('click', () => dialog.showModal());
  $('#btn-close-notes').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.clientX < dialog.getBoundingClientRect().left) dialog.close();
  });

  // ============================================================
  // Plate 01 (v1.0): Cursor-Trailing Paw Steps + Press-to-Lift
  // ============================================================
  const plate0 = $('#plate-imprint');
  const fx0 = $('#fx-0');
  const ctx0 = fx0.getContext('2d');
  const prints = [];
  let pointer0 = { active: false, x: 180, y: 260 };
  let walker = { x: 130, y: 310, lastStepX: 130, lastStepY: 310, side: 1 };

  function dropStep(x, y, angle) {
    const offset = walker.side * 7.5;
    walker.side *= -1;
    prints.push({
      x: x + Math.cos(angle + Math.PI / 2) * offset,
      y: y + Math.sin(angle + Math.PI / 2) * offset,
      angle,
      born: performance.now(),
      life: 3600
    });
    if (prints.length > 24) prints.shift();
  }

  function drawPawPrint(ctx, p, alpha) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle + Math.PI / 2);
    ctx.fillStyle = `rgba(165, 94, 52, ${(0.36 * alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 3, 4.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [tx, ty] of [[-5, -2.5], [-1.9, -4.7], [1.9, -4.7], [5, -2.5]]) {
      ctx.beginPath();
      ctx.ellipse(tx, ty, 1.6, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  fx0.addEventListener('pointermove', (e) => {
    const r = fx0.getBoundingClientRect();
    pointer0.active = true;
    pointer0.x = e.clientX - r.left;
    pointer0.y = e.clientY - r.top;
  });

  fx0.addEventListener('pointerdown', (e) => {
    const r = fx0.getBoundingClientRect();
    pointer0.active = true;
    pointer0.x = e.clientX - r.left;
    pointer0.y = e.clientY - r.top;
    plate0.classList.add('is-lifted');
    $('#lift-badge').hidden = false;
  });

  function endLift0() {
    plate0.classList.remove('is-lifted');
    $('#lift-badge').hidden = true;
  }
  addEventListener('pointerup', endLift0);
  addEventListener('pointercancel', endLift0);

  // ============================================================
  // Plate 02 (v1.0.1): Overhead Cover + 4 Smooth Animated Sleep <-> Wake Postures
  // ============================================================
  const plate1 = $('#plate-sleep');
  const sleepCoverImg = $('#sleep-cover-img');
  const fx1 = $('#fx-1');
  const ctx1 = fx1.getContext('2d');
  let lastMoveTime = performance.now();
  let stillProgress = 0;

  const sleepStoneImg = $('#sleep-stone-img');

  const p2State = {
    phase: 'asleep', // 'asleep' | 'waking' | 'awake' | 'settling'
    wakeAnim: 0,     // continuous [0..1]
    holdStart: 0,
    holdUntil: 0,
    fromPosture: null,
    fromWake: 0,
    trans: 1         // posture crossfade progress [0..1]
  };

  // Feathered offscreen ribcage sample from plate-02.jpg for local breathing (stone stays 100% still!)
  let curlRibBuf = null;
  function ensureCurlRibBuf() {
    if (curlRibBuf || !sleepCoverImg.complete || !sleepCoverImg.naturalWidth) return curlRibBuf;
    const rw = 260, rh = 240;
    const cv = document.createElement('canvas');
    cv.width = rw;
    cv.height = rh;
    const c = cv.getContext('2d');
    // Sample curled back/ribcage (x=370..630, y=450..690 in 864x1152)
    c.drawImage(sleepCoverImg, 370, 450, rw, rh, 0, 0, rw, rh);
    c.globalCompositeOperation = 'destination-in';
    c.save();
    c.translate(rw * 0.5, rh * 0.5);
    c.scale(rw * 0.5, rh * 0.5);
    const g = c.createRadialGradient(0, 0, 0.25, 0, 0, 1);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.62, 'rgba(0,0,0,0.75)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
    curlRibBuf = cv;
    return curlRibBuf;
  }

  function isP2AwakeOrWaking() {
    return p2State.phase === 'waking' || p2State.phase === 'awake' || p2State.wakeAnim > 0.35;
  }

  function updateSleepMeterText() {
    const ed = DATA.editions[lang];
    const meter = $('#sleep-meter');
    if (meter) meter.textContent = isP2AwakeOrWaking() ? ed.sleepStatus.waking : ed.sleepStatus.deep;
  }

  function setSleepPosture(id) {
    if (sleepPosture === id) return;
    p2State.fromPosture = sleepPosture;
    p2State.fromWake = wakeFrameProgress(performance.now());
    p2State.trans = reduced.matches ? 1 : 0;
    sleepPosture = id;
    plate1.dataset.posture = id;
    const ed = DATA.editions[lang];
    document.querySelectorAll('#sleep-modes button').forEach((btn, i) => {
      btn.setAttribute('aria-pressed', String(ed.sleepModes[i].id === sleepPosture));
    });
    // New sleep posture always starts peacefully asleep (no forced wake-then-settle)
    p2State.phase = 'asleep';
    p2State.wakeAnim = 0;
    updateSleepMeterText();
    if (reduced.matches) drawP2(performance.now(), 0);
  }

  function triggerSleepWake() {
    const now = performance.now();
    if (p2State.phase === 'waking' || p2State.phase === 'awake') {
      p2State.phase = reduced.matches ? 'asleep' : 'settling';
      if (reduced.matches) p2State.wakeAnim = 0;
    } else {
      p2State.phase = 'waking';
      if (reduced.matches) {
        p2State.wakeAnim = 1;
        p2State.phase = 'awake';
        p2State.holdStart = now;
        p2State.holdUntil = now + 2200;
      }
    }
    stillProgress = 0;
    $('#sleep-meter').hidden = false;
    updateSleepMeterText();
    if (reduced.matches) drawP2(now, 0);
  }

  plate1.addEventListener('pointermove', () => {
    lastMoveTime = performance.now();
    stillProgress = Math.max(0, stillProgress - 0.12);
  });
  plate1.addEventListener('click', triggerSleepWake);

  function drawP2Posture(postureId, wakeAmt, now, w, h, alpha, dyPx, scaleMul) {
    if (alpha <= 0.002) return;
    const breathPeriod = { curl: 4400, side: 4900, stretch: 5200, loaf: 3900 }[postureId] || 4400;
    const breathWave = reduced.matches ? 0 : 0.5 - 0.5 * Math.cos((now * Math.PI * 2) / breathPeriod);

    if (postureId === 'curl') {
      const nw = 864, nh = 1152;
      const cs = Math.max(w / nw, h / nh);
      const ox = (w - nw * cs) * 0.5;
      const oy = (h - nh * cs) * 0.5;

      ctx1.save();
      ctx1.globalAlpha = alpha;
      const rib = ensureCurlRibBuf();
      if (rib && breathWave > 0.002) {
        const ribAmp = (1 - wakeAmt * 0.65) * 1.9 * cs;
        ctx1.drawImage(
          rib,
          0, 0, 260, 240,
          ox + 370 * cs + breathWave * ribAmp * 0.45,
          oy + 450 * cs - breathWave * ribAmp,
          260 * cs + breathWave * ribAmp * 0.8,
          240 * cs + breathWave * ribAmp * 0.8
        );
      }

      const im = readyImg.get('p2CurlWake');
      if (im && wakeAmt > 0.003) {
        const spec = SPRITES.p2CurlWake;
        const fPos = clamp(wakeAmt * (spec.frames - 1), 0, spec.frames - 1);
        const f0 = Math.floor(fPos);
        const f1 = Math.min(spec.frames - 1, f0 + 1);
        const frac = fPos - f0;
        // Omni frames share a fixed crop in the original 864 × 1152 cover.
        const px = ox + 78 * cs;
        const py = oy + 390 * cs;
        const pw = spec.w * cs;
        const ph = spec.h * cs;
        const drawF = (fi) => ctx1.drawImage(im, (fi % spec.cols) * spec.w, Math.floor(fi / spec.cols) * spec.h, spec.w, spec.h, px, py, pw, ph);
        drawF(f0);
        // Sub-frame blend so the head lift stays silky at any refresh rate
        if (f1 !== f0 && frac > 0.02 && alpha === 1) {
          const ga = ctx1.globalAlpha;
          ctx1.globalAlpha = ga * frac;
          drawF(f1);
          ctx1.globalAlpha = ga;
        }
      }
      ctx1.restore();
      return;
    }

    const key = postureId === 'side' ? 'p2Side' : postureId === 'stretch' ? 'p2Stretch' : 'p2Loaf';
    const im = readyImg.get(key);
    if (!im) return;
    const spec = SPRITES[key];
    const fPos = clamp(wakeAmt * (spec.frames - 1), 0, spec.frames - 1);

    const drawW = w * 0.82;
    const drawH = drawW * 0.5;
    const drawX = (w - drawW) * 0.5;
    const drawY = h * 0.545 - drawH * 0.56;
    const bellyY = drawY + drawH * 0.81;

    ctx1.save();
    ctx1.globalAlpha = alpha;

    // Soft studio ambient & contact shadow on limestone
    const shRx = (postureId === 'loaf' ? 0.24 : 0.34) * drawW * scaleMul;
    const shCx = w * (postureId === 'loaf' ? 0.49 : 0.50);
    ctx1.save();
    ctx1.translate(shCx, bellyY + 2 + dyPx * 0.5);
    ctx1.scale(shRx, Math.max(7, shRx * 0.13));
    const g = ctx1.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    g.addColorStop(0, 'rgba(44, 36, 26, 0.26)');
    g.addColorStop(0.6, 'rgba(44, 36, 26, 0.11)');
    g.addColorStop(1, 'rgba(44, 36, 26, 0)');
    ctx1.fillStyle = g;
    ctx1.fillRect(-1, -1, 2, 2);
    ctx1.restore();

    // Subtle chest-breathing expansion anchored at belly floor when asleep
    const bScaleY = 1 + (1 - wakeAmt) * breathWave * 0.015;
    const bScaleX = 1 + (1 - wakeAmt) * breathWave * 0.005;
    ctx1.translate(w * 0.5, bellyY + dyPx);
    ctx1.scale(bScaleX * scaleMul, bScaleY * scaleMul);
    ctx1.translate(-w * 0.5, -bellyY);

    const fRound = Math.round(fPos);
    const sx = (fRound % spec.cols) * spec.w;
    const sy = Math.floor(fRound / spec.cols) * spec.h;
    ctx1.drawImage(im, sx, sy, spec.w, spec.h, drawX, drawY, drawW, drawH);
    ctx1.restore();
  }

  function wakeFrameProgress(now) {
    // The filmed lift already eases in and out. Rewinding it to blink
    // during the hold would move the whole head.
    if (sleepPosture === 'curl') return p2State.wakeAnim;
    const elapsed = now - p2State.holdStart;
    if (p2State.phase === 'awake' && !reduced.matches && elapsed > 820 && elapsed < 1320) {
      return 1 - Math.sin((elapsed - 820) * Math.PI / 500) * 0.22;
    }
    return smoother01(p2State.wakeAnim);
  }

  function drawP2(now, dt) {
    const r = fx1.getBoundingClientRect();
    const w = r.width, h = r.height;
    if (!w || !h) return;
    ctx1.clearRect(0, 0, w, h);

    // Advance gentle sleep <-> wake animation curve (unhurried drowsy rise & cozy settle)
    const prevStatus = isP2AwakeOrWaking();
    if (p2State.phase === 'waking') {
      p2State.wakeAnim = Math.min(1, p2State.wakeAnim + dt / (sleepPosture === 'curl' ? 1.6 : 1.15));
      if (p2State.wakeAnim >= 1) {
        p2State.wakeAnim = 1;
        p2State.phase = 'awake';
        p2State.holdStart = now;
        p2State.holdUntil = now + 1850;
      }
    } else if (p2State.phase === 'awake') {
      if (now >= p2State.holdUntil) {
        p2State.phase = 'settling';
      }
    } else if (p2State.phase === 'settling') {
      p2State.wakeAnim = Math.max(0, p2State.wakeAnim - dt / (sleepPosture === 'curl' ? 1.7 : 1.30));
      if (p2State.wakeAnim <= 0) {
        p2State.wakeAnim = 0;
        p2State.phase = 'asleep';
      }
    }
    if (isP2AwakeOrWaking() !== prevStatus) updateSleepMeterText();

    // Advance sleep posture crossfade transition [0..1]
    if (p2State.trans < 1) {
      p2State.trans = Math.min(1, p2State.trans + dt / 0.78);
      if (p2State.trans >= 1) p2State.fromPosture = null;
    }

    const effectiveWake = wakeFrameProgress(now);

    const transEase = p2State.trans < 1 && p2State.fromPosture ? smoother01(p2State.trans) : 1;
    const fromIsStone = p2State.fromPosture && p2State.fromPosture !== 'curl' ? 1 : 0;
    const toIsStone = sleepPosture !== 'curl' ? 1 : 0;
    const stoneAlpha = p2State.trans < 1 && p2State.fromPosture
      ? fromIsStone * (1 - transEase) + toIsStone * transEase
      : toIsStone;

    // Composite empty limestone backdrop in exact lockstep with posture sprites
    const stoneImg = readyImg.get('p2Stone') || (sleepStoneImg && sleepStoneImg.complete && sleepStoneImg.naturalWidth ? sleepStoneImg : null);
    if (stoneImg && stoneAlpha > 0.002) {
      const nw = 864, nh = 1152;
      const cs = Math.max(w / nw, h / nh);
      const ox = (w - nw * cs) * 0.5;
      const oy = (h - nh * cs) * 0.5;
      ctx1.save();
      ctx1.globalAlpha = stoneAlpha;
      ctx1.drawImage(stoneImg, 0, 0, nw, nh, ox, oy, nw * cs, nh * cs);
      ctx1.restore();
    }

    if (transEase < 1 && p2State.fromPosture) {
      drawP2Posture(p2State.fromPosture, p2State.fromWake, now, w, h, 1 - transEase, 3 * transEase, 1 - 0.015 * transEase);
      drawP2Posture(sleepPosture, effectiveWake, now, w, h, transEase, -3 * (1 - transEase), 1 - 0.015 * (1 - transEase));
    } else {
      drawP2Posture(sleepPosture, effectiveWake, now, w, h, 1, 0, 1);
    }

    // Stillness meter & delicate terracotta breathing ripples
    const waking = isP2AwakeOrWaking() || p2State.wakeAnim > 0.02;
    const idleSec = (now - lastMoveTime) / 1000;
    const want = !waking && idleSec > 1.0 ? 1 : 0;
    stillProgress += (want - stillProgress) * 0.045;
    $('#sleep-meter').hidden = !waking && stillProgress < 0.35;

    if (stillProgress > 0.03 && !reduced.matches) {
      const cx = w * 0.51;
      const cy = h * (sleepPosture === 'curl' ? 0.56 : 0.54);
      const baseR = Math.min(w, h) * 0.23;
      const cycle = (now / 4400) % 1;
      for (let k = 0; k < 3; k++) {
        const phase = (cycle + k / 3) % 1;
        const rad = baseR + phase * baseR * 0.92;
        const alpha = (1 - phase) * 0.24 * stillProgress;
        ctx1.beginPath();
        ctx1.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx1.strokeStyle = `rgba(165, 94, 52, ${alpha.toFixed(3)})`;
        ctx1.lineWidth = 1;
        ctx1.stroke();
      }
    }
  }

  // ============================================================
  // Plate 03 (v1.1.0): Refined Architectural Scale + KINTO Film Tone + 72f 46fps
  // ============================================================
  const plate2 = $('#plate-shadow');
  const fx2 = $('#fx-2');
  const ctx2 = fx2.getContext('2d');
  const echoLayer = $('#echo-layer');
  const pMenu = $('#plate-menu');

  const shadBuf = document.createElement('canvas');
  shadBuf.width = 420;
  shadBuf.height = 404;
  const shadCtx = shadBuf.getContext('2d');

  let voiceIdx = 0;
  let p3ClickTimer = 0;
  const p3State = {
    clip: 'p3Blink',
    startedAt: performance.now(),
    catAlpha: 1
  };

  function spawnVoiceBubble() {
    const r = plate2.getBoundingClientRect();
    const v = DATA.voices[voiceIdx % DATA.voices.length];
    voiceIdx++;
    const el = document.createElement('span');
    el.className = 'echo-word';
    el.lang = v.locale;
    el.style.left = `${Math.round(r.width * 0.68)}px`;
    el.style.top = `${Math.round(r.height * 0.35)}px`;
    el.textContent = v.text;
    const sm = document.createElement('small');
    sm.textContent = v.lang;
    el.appendChild(sm);
    echoLayer.replaceChildren(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 2150);
  }

  function playP3Clip(clipKey, withVoice = false) {
    if (isResting) {
      isResting = false;
      plate2.classList.remove('is-resting');
      renderUI();
    }
    p3State.clip = clipKey;
    p3State.startedAt = performance.now();
    if (withVoice) spawnVoiceBubble();
    else echoLayer.replaceChildren();
  }

  function toggleP3Rest() {
    isResting = !isResting;
    plate2.classList.toggle('is-resting', isResting);
    if (!isResting) {
      p3State.clip = 'p3Blink';
      p3State.startedAt = performance.now();
    }
    renderUI();
  }

  plate2.addEventListener('click', (e) => {
    if (e.target.closest('#plate-menu') || e.target.closest('.plate-menubar')) return;
    if (isResting) {
      toggleP3Rest();
      return;
    }
    if (e.detail >= 2) {
      clearTimeout(p3ClickTimer);
      playP3Clip('p3Wave', false);
      return;
    }
    clearTimeout(p3ClickTimer);
    p3ClickTimer = setTimeout(() => {
      playP3Clip('p3Tilt', true);
    }, 185);
  });

  function openPlateMenu(clientX, clientY) {
    const r = plate2.getBoundingClientRect();
    pMenu.hidden = false;
    const mw = pMenu.offsetWidth || 150;
    const mh = pMenu.offsetHeight || 140;
    pMenu.style.left = `${clamp(clientX - r.left, 10, r.width - mw - 10)}px`;
    pMenu.style.top = `${clamp(clientY - r.top, 32, r.height - mh - 10)}px`;
  }

  plate2.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    openPlateMenu(e.clientX, e.clientY);
  });

  $('#menubar-pill').addEventListener('click', (e) => {
    e.stopPropagation();
    if (isResting) {
      toggleP3Rest();
      return;
    }
    if (!pMenu.hidden) { pMenu.hidden = true; return; }
    const r = e.currentTarget.getBoundingClientRect();
    openPlateMenu(r.right - 148, r.bottom + 6);
  });

  pMenu.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-p3]');
    if (!btn) return;
    const act = btn.dataset.p3;
    pMenu.hidden = true;
    if (act === 'tilt') playP3Clip('p3Tilt', true);
    else if (act === 'wave') playP3Clip('p3Wave', false);
    else if (act === 'itch') playP3Clip('p3Itch', false);
    else if (act === 'rest') toggleP3Rest();
  });

  function drawP3(now) {
    const r = fx2.getBoundingClientRect();
    const w = r.width, h = r.height;
    if (!w || !h) return;
    ctx2.clearRect(0, 0, w, h);

    const targetAlpha = isResting ? 0 : 1;
    p3State.catAlpha += (targetAlpha - p3State.catAlpha) * 0.14;
    if (p3State.catAlpha < 0.01) return;

    let clipKey = p3State.clip;
    let spec = SPRITES[clipKey];
    const elapsed = (now - p3State.startedAt) / 1000;
    let frame = 0;

    if (reduced.matches) {
      frame = clipKey === 'p3Wave' ? 32 : clipKey === 'p3Tilt' ? 34 : 0;
    } else if (clipKey === 'p3Blink') {
      const cycle = elapsed % 3.9;
      const dur = spec.frames / spec.fps;
      frame = cycle < dur ? Math.floor(cycle * spec.fps) : 0;
    } else {
      const dur = spec.frames / spec.fps;
      if (elapsed >= dur) {
        p3State.clip = 'p3Blink';
        p3State.startedAt = now;
        clipKey = 'p3Blink';
        spec = SPRITES.p3Blink;
        frame = 0;
      } else {
        frame = Math.min(spec.frames - 1, Math.floor(elapsed * spec.fps));
      }
    }

    const im = readyImg.get(clipKey);
    if (!im) return;

    const sx = (frame % spec.cols) * spec.w;
    const sy = Math.floor(frame / spec.cols) * spec.h;
    // Delicate architectural KINTO proportion (~34.2% of frame height -> super-sampled >2x Retina!)
    const scale = (h * 0.342) / 386;
    const cx = w * 0.555;
    const floorY = h * 0.768 - (1 - p3State.catAlpha) * 20;

    ctx2.save();
    ctx2.globalAlpha = p3State.catAlpha;
    ctx2.imageSmoothingEnabled = true;
    ctx2.imageSmoothingQuality = 'high';

    // 1. Live cast plaster wall shadow projected along diagonal window sunbeam
    shadCtx.clearRect(0, 0, shadBuf.width, shadBuf.height);
    shadCtx.globalCompositeOperation = 'source-over';
    shadCtx.drawImage(im, sx, sy, spec.w, spec.h, 0, 0, spec.w, spec.h);
    shadCtx.globalCompositeOperation = 'source-in';
    shadCtx.fillStyle = 'rgba(58, 50, 40, 0.20)';
    shadCtx.fillRect(0, 0, spec.w, spec.h);

    ctx2.save();
    ctx2.filter = 'blur(7px)';
    ctx2.translate(cx + 30 * scale, floorY - 13 * scale);
    ctx2.transform(1, 0.035, 0.14, 0.94, 0, 0);
    ctx2.drawImage(shadBuf, 0, 0, spec.w, spec.h, -spec.ax * scale, -spec.ay * scale, spec.w * scale, spec.h * scale);
    ctx2.restore();

    // 2. Soft stone contact shadow on travertine ledge
    ctx2.save();
    ctx2.translate(cx - 4 * scale, floorY + 1.5 * scale);
    ctx2.scale(74 * scale, 9.5 * scale);
    const g = ctx2.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(46, 38, 28, 0.30)');
    g.addColorStop(0.58, 'rgba(46, 38, 28, 0.11)');
    g.addColorStop(1, 'rgba(46, 38, 28, 0)');
    ctx2.fillStyle = g;
    ctx2.fillRect(-1, -1, 2, 2);
    ctx2.restore();

    // 3. Super-sampled KINTO film-toned RongRong
    ctx2.drawImage(im, sx, sy, spec.w, spec.h, cx - spec.ax * scale, floorY - spec.ay * scale, spec.w * scale, spec.h * scale);
    ctx2.restore();
  }

  // ============================================================
  // Plate 04 (v1.2.0): Height-aware window crossings
  // ============================================================
  const plate3 = $('#plate-threshold');
  const winA = $('#win-a');
  const winB = $('#win-b');
  const fx3 = $('#fx-3');
  const ctx3 = fx3.getContext('2d');

  const winState = {
    aTop: 55,
    bTop: 32,
    dragging: null
  };

  const p4State = {
    perch: 'a',
    xPct: 0.2525,   // persistent normalized X [0..1] — never teleports!
    facing: 1,      // 1 = right, -1 = left — never pops/mirror-flips without p4Turn!
    mode: 'idle',   // 'idle' | 'watching' | 'sequence'
    seq: [],
    seqStart: 0,
    targetPerch: 'a',
    pendingTap: null
  };

  function classifyTier(risePt) {
    if (risePt >= 54) return 'press';
    if (risePt >= 30) return 'hop';
    if (risePt >= 16) return 'step';
    if (risePt <= -16) return 'down';
    return 'level';
  }

  function updateDeltaUI() {
    const ed = DATA.editions[lang];
    const fromTop = p4State.perch === 'a' ? winState.aTop : winState.bTop;
    const toTop = p4State.perch === 'a' ? winState.bTop : winState.aTop;
    const risePct = fromTop - toTop;
    const risePt = Math.round(risePct * 2.5);
    const tier = classifyTier(risePt);
    const sign = risePt > 0 ? '+' : '';
    $('#delta-pill').textContent = `Δ ${sign}${risePt} pt · ${ed.tiers[tier]}`;

    const topMin = Math.min(winState.aTop, winState.bTop);
    const diffAbs = Math.max(0.8, Math.abs(winState.aTop - winState.bTop));
    plate3.style.setProperty('--delta-top', `${topMin.toFixed(2)}%`);
    plate3.style.setProperty('--delta-h', `${diffAbs.toFixed(2)}%`);
  }

  function applyWinPositions() {
    plate3.style.setProperty('--win-a-top', `${winState.aTop.toFixed(2)}%`);
    plate3.style.setProperty('--win-b-top', `${winState.bTop.toFixed(2)}%`);
    updateDeltaUI();
  }

  function sideY(side, h) {
    return h * ((side === 'a' ? winState.aTop : winState.bTop) / 100);
  }

  function sideCenterPct(side) {
    return side === 'a' ? 0.2525 : 0.7475;
  }

  function p4Scale(w) {
    // The extended tail reaches 169 sprite pixels from the seated anchor.
    // Keep 176 pixels of clearance on both sides, even on narrow phones.
    return Math.min(0.76, w * 0.2525 / 176);
  }

  function dotPerchPct(side, w, s) {
    // Sit right of the corner dot while keeping walk/turn/settle bodies inside the plate
    const leftPct = side === 'a' ? 0.045 : 0.54;
    const basePct = leftPct + (112 * s) / w;
    return side === 'a' ? Math.max(basePct, (156 * s) / w) : basePct;
  }

  function addWalkStage(stages, side, fromXPct, toXPct, facing, w, s) {
    const distPx = Math.abs(toXPct - fromXPct) * w;
    if (distPx < 4) return fromXPct;
    const dur = Math.max(0.28, distPx / (165 * Math.max(0.5, s)) + 0.08);
    stages.push({ type: 'walkSame', clip: 'p4Walk', dur, side, fromXPct, toXPct, facing });
    return toXPct;
  }

  function crossingTiming(clip, risePt, firstFrame = 0) {
    const c = SPRITES[clip];
    const extra = Math.min(0.16, Math.abs(risePt) * 0.002);
    const offset = firstFrame / c.fps;
    return { clip, extra, offset, dur: (c.frames - 1) / c.fps + extra - offset };
  }

  function crossingFrame(c, elapsed, extra) {
    // Ease in from the crouch and recover by paw contact. Pose and shadow
    // use the same clock so a longer reach never slides the planted paws.
    const start = (c.t0 - 8) / c.fps;
    const end = (c.t1 + 4) / c.fps + extra;
    const progress = smooth01((elapsed - start) / (end - start));
    return (elapsed - extra * progress) * c.fps;
  }

  function startP4Crossing(targetSide, thenTap = false) {
    if (targetSide === p4State.perch && p4State.mode !== 'sequence') {
      if (thenTap) startP4Tap(targetSide);
      return;
    }
    // If already mid-sequence, wait or start cleanly from current live perch if still on source window
    if (p4State.mode === 'sequence') {
      if (p4State.targetPerch === targetSide) {
        if (thenTap) p4State.pendingTap = targetSide;
        return;
      }
    }

    const r = fx3.getBoundingClientRect();
    const w = r.width || 360;
    const s = p4Scale(w);
    const fromSide = p4State.perch;
    const destXPct = thenTap ? dotPerchPct(targetSide, w, s) : sideCenterPct(targetSide);
    const dir = targetSide === 'b' ? 1 : -1;
    const risePct = fromSide === 'a' ? winState.aTop - winState.bTop : winState.bTop - winState.aTop;
    const risePt = Math.round(risePct * 2.5);
    const tier = classifyTier(risePt);

    if (reduced.matches) {
      p4State.perch = targetSide;
      p4State.xPct = destXPct;
      p4State.facing = thenTap ? -1 : dir;
      p4State.mode = 'idle';
      updateDeltaUI();
      if (thenTap) pulseDot(targetSide);
      drawP4(performance.now());
      return;
    }

    const stages = [];
    let curX = p4State.xPct;
    let curFacing = p4State.facing;

    // 1. Smoothly rise from seated posture (pixel-locked to p4Sit!)
    stages.push({ type: 'static', clip: 'p4Rise', dur: 0.56, side: fromSide, xPct: curX, facing: curFacing });

    // 2. Smooth 3D turnaround if facing away from target window (zero instant mirror-flip!)
    if (curFacing !== dir) {
      stages.push({ type: 'turn', clip: 'p4Turn', dur: 0.60, side: fromSide, xPct: curX, fromFacing: curFacing, toFacing: dir });
      curFacing = dir;
    }

    if (tier === 'press' || tier === 'hop' || tier === 'step') {
      const crossClip = tier === 'press' ? 'p4Press' : tier === 'hop' ? 'p4Hop' : 'p4Step';
      const c = SPRITES[crossClip];
      // Position takeoff so front paws reach comfortably onto target window with minimal residual stretch
      const idealLand = sideCenterPct(targetSide);
      const nativeSpanPct = (c.dx * s) / w;
      const takeMin = fromSide === 'a' ? 0.14 : 0.62;
      const takeMax = fromSide === 'a' ? 0.34 : 0.86;
      const takeX = clamp(idealLand - dir * nativeSpanPct, takeMin, takeMax);
      const landX = clamp(takeX + dir * nativeSpanPct, targetSide === 'a' ? 0.16 : 0.63, targetSide === 'a' ? 0.36 : 0.84);

      curX = addWalkStage(stages, fromSide, curX, takeX, curFacing, w, s);
      // Press already looks up before lifting a paw. Hop needs just the
      // first glance of the two in p4Look, ending back in its neutral pose.
      const liftEnd = tier === 'press' ? 14 : 0;
      if (tier === 'press' || tier === 'hop') {
        stages.push({
          type: 'static', clip: liftEnd ? crossClip : 'p4Look',
          lastFrame: liftEnd || 25, dur: 0.86,
          side: fromSide, xPct: curX, facing: curFacing
        });
      }
      stages.push({
        type: 'cross',
        ...crossingTiming(crossClip, risePt, liftEnd),
        fromSide,
        toSide: targetSide,
        fromXPct: curX,
        toXPct: landX,
        facing: curFacing
      });
      curX = landX;
    } else if (tier === 'down') {
      // Walk to inner edge, hop diagonally down across the gap, then stroll to perch
      const takeX = fromSide === 'a' ? 0.365 : 0.635;
      const landX = targetSide === 'a' ? 0.375 : 0.625;
      curX = addWalkStage(stages, fromSide, curX, takeX, curFacing, w, s);
      stages.push({
        type: 'cross',
        ...crossingTiming('p4Descend', risePt),
        fromSide,
        toSide: targetSide,
        fromXPct: curX,
        toXPct: landX,
        facing: curFacing
      });
      curX = landX;
    } else {
      // Level walk continuously across both aligned windows
      const distPx = Math.abs(destXPct - curX) * w;
      const walkDur = Math.max(0.54, distPx / (162 * Math.max(0.5, s)) + 0.10);
      stages.push({
        type: 'walkCross',
        clip: 'p4Walk',
        dur: walkDur,
        fromSide,
        toSide: targetSide,
        fromXPct: curX,
        toXPct: destXPct,
        facing: curFacing
      });
      curX = destXPct;
    }

    // 3. Stroll on destination window to final perch (or corner dot) if needed
    if (Math.abs(destXPct - curX) * w >= 5) {
      const wantDir = destXPct > curX ? 1 : -1;
      if (curFacing !== wantDir) {
        stages.push({ type: 'turn', clip: 'p4Turn', dur: 0.58, side: targetSide, xPct: curX, fromFacing: curFacing, toFacing: wantDir });
        curFacing = wantDir;
      }
      curX = addWalkStage(stages, targetSide, curX, destXPct, curFacing, w, s);
    }

    // If heading to tap the top-left corner dot, ensure she faces left toward the dot before sitting
    if (thenTap && curFacing !== -1) {
      stages.push({ type: 'turn', clip: 'p4Turn', dur: 0.58, side: targetSide, xPct: curX, fromFacing: curFacing, toFacing: -1 });
      curFacing = -1;
    }

    // 4. Smoothly settle back to seated posture (pixel-locked to p4Sit!)
    stages.push({ type: 'static', clip: 'p4Settle', dur: 0.58, side: targetSide, xPct: curX, facing: curFacing });

    if (thenTap) {
      stages.push({
        type: 'waveTap',
        clip: 'p4Wave',
        dur: SPRITES.p4Wave.frames / SPRITES.p4Wave.fps,
        side: targetSide,
        xPct: curX,
        facing: -1,
        pulsed: false
      });
    }

    p4State.mode = 'sequence';
    p4State.seq = stages;
    p4State.seqStart = performance.now();
    p4State.targetPerch = targetSide;
    p4State.endXPct = curX;
    p4State.endFacing = curFacing;
    p4State.pendingTap = null;
  }

  function pulseDot(side) {
    const dot = plate3.querySelector(`[data-dot="${side}"]`);
    const sheet = side === 'a' ? winA : winB;
    dot.classList.add('is-tapped');
    sheet.classList.add('is-pulsed');
    setTimeout(() => {
      dot.classList.remove('is-tapped');
      sheet.classList.remove('is-pulsed');
    }, 900);
  }

  function startP4Tap(side) {
    if (p4State.mode === 'sequence') {
      p4State.pendingTap = side;
      return;
    }
    if (p4State.perch !== side) {
      startP4Crossing(side, true);
      return;
    }

    const r = fx3.getBoundingClientRect();
    const w = r.width || 360;
    const s = p4Scale(w);
    const dotX = dotPerchPct(side, w, s);

    if (reduced.matches) {
      p4State.xPct = dotX;
      p4State.facing = -1;
      pulseDot(side);
      drawP4(performance.now());
      return;
    }

    const stages = [];
    let curX = p4State.xPct;
    let curFacing = p4State.facing;

    // Walk smoothly over to the corner dot if not already perched beside it!
    if (Math.abs(curX - dotX) * w > 6 || curFacing !== -1) {
      stages.push({ type: 'static', clip: 'p4Rise', dur: 0.52, side, xPct: curX, facing: curFacing });
      const moveDir = Math.abs(curX - dotX) * w > 6 ? (dotX > curX ? 1 : -1) : -1;
      if (curFacing !== moveDir) {
        stages.push({ type: 'turn', clip: 'p4Turn', dur: 0.56, side, xPct: curX, fromFacing: curFacing, toFacing: moveDir });
        curFacing = moveDir;
      }
      curX = addWalkStage(stages, side, curX, dotX, curFacing, w, s);
      if (curFacing !== -1) {
        stages.push({ type: 'turn', clip: 'p4Turn', dur: 0.56, side, xPct: curX, fromFacing: curFacing, toFacing: -1 });
        curFacing = -1;
      }
      stages.push({ type: 'static', clip: 'p4Settle', dur: 0.54, side, xPct: curX, facing: -1 });
    }

    stages.push({
      type: 'waveTap',
      clip: 'p4Wave',
      dur: SPRITES.p4Wave.frames / SPRITES.p4Wave.fps,
      side,
      xPct: curX,
      facing: -1,
      pulsed: false
    });

    p4State.mode = 'sequence';
    p4State.seq = stages;
    p4State.seqStart = performance.now();
    p4State.targetPerch = side;
    p4State.endXPct = curX;
    p4State.endFacing = -1;
    p4State.pendingTap = null;
  }

  function bindWindowDrag(el, side) {
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.margin-dot')) return;
      winState.dragging = {
        side,
        id: e.pointerId,
        startY: e.clientY,
        startTop: side === 'a' ? winState.aTop : winState.bTop,
        moved: false
      };
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-dragging');

      if (p4State.mode === 'idle' && side !== p4State.perch) {
        p4State.mode = 'watching';
      }
    });

    el.addEventListener('pointermove', (e) => {
      const d = winState.dragging;
      if (!d || d.id !== e.pointerId) return;
      const dy = e.clientY - d.startY;
      if (Math.abs(dy) > 3) d.moved = true;
      const h = plate3.getBoundingClientRect().height || 460;
      const nextTop = clamp(d.startTop + (dy / h) * 100, 24, 62);
      if (side === 'a') winState.aTop = nextTop;
      else winState.bTop = nextTop;
      applyWinPositions();
    });

    function finishDrag(e) {
      const d = winState.dragging;
      if (!d || d.id !== e.pointerId) return;
      winState.dragging = null;
      el.classList.remove('is-dragging');
      const other = p4State.perch === 'a' ? 'b' : 'a';
      if (d.moved) {
        startP4Crossing(other, false);
      } else if (side !== p4State.perch) {
        startP4Crossing(side, false);
      } else {
        p4State.mode = 'idle';
      }
    }
    el.addEventListener('pointerup', finishDrag);
    el.addEventListener('pointercancel', finishDrag);
  }

  bindWindowDrag(winA, 'a');
  bindWindowDrag(winB, 'b');

  plate3.querySelectorAll('.margin-dot').forEach((dot) => {
    dot.addEventListener('click', (e) => {
      e.stopPropagation();
      startP4Tap(dot.dataset.dot);
    });
  });

  function drawP4Sprite(key, frame, x, y, scale, flip) {
    const im = readyImg.get(key);
    if (!im) return;
    const c = SPRITES[key];
    const f = clamp(Math.round(frame), 0, c.frames - 1);
    const sx = (f % c.cols) * c.w;
    const sy = Math.floor(f / c.cols) * c.h;
    ctx3.save();
    ctx3.imageSmoothingEnabled = true;
    ctx3.imageSmoothingQuality = 'high';
    ctx3.translate(x, y);
    ctx3.scale(flip ? -scale : scale, scale);
    ctx3.drawImage(im, sx, sy, c.w, c.h, -c.ax, -c.ay, c.w, c.h);
    ctx3.restore();
  }

  function drawP4Shadow(x, y, rx, alpha) {
    if (alpha <= 0.02) return;
    ctx3.save();
    ctx3.translate(x, y);
    ctx3.scale(rx, Math.max(3, rx * 0.12));
    const g = ctx3.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(42, 34, 24, ${(0.28 * alpha).toFixed(3)})`);
    g.addColorStop(1, 'rgba(42, 34, 24, 0)');
    ctx3.fillStyle = g;
    ctx3.fillRect(-1, -1, 2, 2);
    ctx3.restore();
  }

  function drawP4(now) {
    const r = fx3.getBoundingClientRect();
    const w = r.width, h = r.height;
    if (!w || !h) return;
    ctx3.clearRect(0, 0, w, h);

    const s = p4Scale(w);

    if (p4State.mode === 'watching') {
      const x = p4State.xPct * w;
      const y = sideY(p4State.perch, h);
      drawP4Shadow(x, y, 50 * s, 0.92);
      drawP4Sprite('p4Sit', 0, x, y, s, p4State.facing < 0);
      return;
    }

    if (p4State.mode === 'sequence') {
      let t = (now - p4State.seqStart) / 1000;
      let stage = null;
      for (const st of p4State.seq) {
        if (t < st.dur) { stage = st; break; }
        t -= st.dur;
      }

      if (!stage) {
        p4State.perch = p4State.targetPerch;
        p4State.xPct = p4State.endXPct;
        p4State.facing = p4State.endFacing;
        p4State.mode = 'idle';
        updateDeltaUI();
        if (p4State.pendingTap) {
          const side = p4State.pendingTap;
          p4State.pendingTap = null;
          startP4Tap(side);
          // Draw the landing pose below while the queued tap starts next frame.
        }
      } else {
        const p = clamp(t / stage.dur, 0, 1);
        if (stage.type === 'static') {
          const x = stage.xPct * w;
          const y = sideY(stage.side, h);
          const c = SPRITES[stage.clip];
          p4State.xPct = stage.xPct;
          p4State.facing = stage.facing;
          drawP4Shadow(x, y, 56 * s, 0.9);
          drawP4Sprite(stage.clip, p * (stage.lastFrame ?? c.frames - 1), x, y, s, stage.facing < 0);
          return;
        }
        if (stage.type === 'turn') {
          // Exact 6px anchor compensation guarantees 0.0px seam before & after 180-deg turn
          const baseX = stage.xPct * w;
          const x = baseX - stage.fromFacing * 6 * s * smooth01(p);
          const y = sideY(stage.side, h);
          const c = SPRITES.p4Turn;
          p4State.xPct = stage.xPct;
          drawP4Shadow(baseX, y, 56 * s, 0.9);
          drawP4Sprite('p4Turn', p * (c.frames - 1), x, y, s, stage.fromFacing < 0);
          return;
        }
        if (stage.type === 'walkSame') {
          const ep = walkEase(p);
          const curXPct = stage.fromXPct + (stage.toXPct - stage.fromXPct) * ep;
          const x = curXPct * w;
          const y = sideY(stage.side, h);
          const f = (t * SPRITES.p4Walk.fps) % SPRITES.p4Walk.frames;
          p4State.xPct = curXPct;
          p4State.facing = stage.facing;
          drawP4Shadow(x, y, 64 * s, 0.9);
          drawP4Sprite('p4Walk', f, x, y, s, stage.facing < 0);
          return;
        }
        if (stage.type === 'walkCross') {
          const ep = walkEase(p);
          const curXPct = stage.fromXPct + (stage.toXPct - stage.fromXPct) * ep;
          const x = curXPct * w;
          const yFrom = sideY(stage.fromSide, h);
          const yTo = sideY(stage.toSide, h);
          // Smoothly transition support height across the 46%..54% window gap
          const gapT = smooth01((Math.abs(curXPct - stage.fromXPct)) / Math.max(0.08, Math.abs(stage.toXPct - stage.fromXPct)));
          const y = yFrom + (yTo - yFrom) * smooth01((gapT - 0.32) / 0.36);
          const f = (t * SPRITES.p4Walk.fps) % SPRITES.p4Walk.frames;
          p4State.xPct = curXPct;
          p4State.facing = stage.facing;
          drawP4Shadow(x, y, 64 * s, 0.9);
          drawP4Sprite('p4Walk', f, x, y, s, stage.facing < 0);
          return;
        }
        if (stage.type === 'cross') {
          const fromX = stage.fromXPct * w;
          const toX = stage.toXPct * w;
          const fromY = sideY(stage.fromSide, h);
          const toY = sideY(stage.toSide, h);
          const c = SPRITES[stage.clip];
          const f = crossingFrame(c, t + stage.offset, stage.extra);
          const airP = smooth01((f - c.t0) / (c.t1 - c.t0));
          const dir = stage.facing;
          const actualDx = Math.abs(toX - fromX);
          const actualRise = fromY - toY;
          const resX = (actualDx - c.dx * s) * airP * dir;
          const resY = -(actualRise - c.rise * s) * airP;
          p4State.xPct = stage.fromXPct + (stage.toXPct - stage.fromXPct) * airP;
          drawP4Shadow(fromX, fromY, 56 * s, 1 - airP);
          drawP4Shadow(toX, toY, 56 * s, airP);
          drawP4Sprite(stage.clip, f, fromX + resX, fromY + resY, s, dir < 0);
          return;
        }
        if (stage.type === 'waveTap') {
          if (!stage.pulsed && p >= 0.34) {
            stage.pulsed = true;
            pulseDot(stage.side);
          }
          const x = stage.xPct * w;
          const y = sideY(stage.side, h);
          const c = SPRITES.p4Wave;
          p4State.xPct = stage.xPct;
          p4State.facing = -1;
          drawP4Shadow(x, y, 48 * s, 0.92);
          drawP4Sprite('p4Wave', p * (c.frames - 1), x, y, s, true);
          return;
        }
      }
    }

    // Calm seated idle with peaceful slow blink
    const x = p4State.xPct * w;
    const y = sideY(p4State.perch, h);
    const cycle = (now / 1000) % 4.3;
    const blinkDur = SPRITES.p4Sit.frames / SPRITES.p4Sit.fps;
    const f = (!reduced.matches && cycle < blinkDur) ? cycle * SPRITES.p4Sit.fps : 0;
    drawP4Shadow(x, y, 48 * s, 0.92);
    drawP4Sprite('p4Sit', f, x, y, s, p4State.facing < 0);
  }

  // ============================================================
  // Shared Animation Loop & Non-Destructive Canvas Sizing
  // ============================================================
  function resizeCanvas(cv, ctx) {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const tw = Math.round(r.width * dpr);
    const th = Math.round(r.height * dpr);
    if (cv.width !== tw || cv.height !== th) {
      cv.width = tw;
      cv.height = th;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function ensureCanvasesSized() {
    resizeCanvas(fx0, ctx0);
    resizeCanvas(fx1, ctx1);
    resizeCanvas(fx2, ctx2);
    resizeCanvas(fx3, ctx3);
  }

  function handleWindowResize() {
    measureSpread();
    ensureCanvasesSized();
  }

  let lastFrame = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    if (activeIdx === 0) {
      resizeCanvas(fx0, ctx0);
      const r = fx0.getBoundingClientRect();
      if (pointer0.active && r.width) {
        const goalX = clamp(pointer0.x - 32, 24, r.width - 24);
        const goalY = clamp(pointer0.y + 28, 24, r.height - 24);
        const dx = goalX - walker.x;
        const dy = goalY - walker.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          const step = Math.min(dist, 155 * dt);
          walker.x += (dx / dist) * step;
          walker.y += (dy / dist) * step;
          if (Math.hypot(walker.x - walker.lastStepX, walker.y - walker.lastStepY) > 26) {
            dropStep(walker.x, walker.y, Math.atan2(dy, dx));
            walker.lastStepX = walker.x;
            walker.lastStepY = walker.y;
          }
        }
      }
      ctx0.clearRect(0, 0, r.width, r.height);
      for (let i = prints.length - 1; i >= 0; i--) {
        const p = prints[i];
        const age = now - p.born;
        if (age >= p.life) { prints.splice(i, 1); continue; }
        const alpha = Math.min(1, age / 220) * Math.pow(1 - age / p.life, 1.4);
        drawPawPrint(ctx0, p, alpha);
      }
    } else if (activeIdx === 1) {
      resizeCanvas(fx1, ctx1);
      drawP2(now, dt);
    } else if (activeIdx === 2) {
      resizeCanvas(fx2, ctx2);
      drawP3(now);
    } else if (activeIdx === 3) {
      resizeCanvas(fx3, ctx3);
      drawP4(now);
    }

    if (!reduced.matches) requestAnimationFrame(tick);
  }

  addEventListener('resize', handleWindowResize);
  applyWinPositions();
  renderUI();
  openFold(clamp(Math.trunc(Number(params.get('v'))) || 0, 0, 3));
  handleWindowResize();
  if (!reduced.matches) requestAnimationFrame(tick);
})();
