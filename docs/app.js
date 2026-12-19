(() => {
  'use strict';

  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ============================================================
     Hero photograph anchor configuration (SINGLE SWAP POINT)
     To replace the hero photo:
     1. Replace assets/hero-scene.webp
     2. Update naturalW/naturalH and the normalized MacBook Air
        top bezel coordinates (lidX1, lidX2, lidY) below.
     ============================================================ */
  const SCENE = {
    naturalW: 1600,
    naturalH: 1000,
    lidX1: 0.37188,
    lidX2: 0.68375,
    lidY: 0.44500,
    bezelBottomX: 0.37000, // MacBook Air left display edge where it meets the stainless-steel desk
    deskY: 0.76400,        // brushed stainless-steel table plane beside the MacBook hinge
    // Relative horizontal position [0..1] along the MacBook Air top bezel
    sitT: 0.72,    // balanced on the right third, echoing the iced Americano glass below
    ledgeT: 0.46,  // draped paw & tail hanging over the sleek bezel onto the misty display
  };

  function getObjectPosition() {
    const vw = window.innerWidth;
    if (vw <= 600) return { x: 0.525, y: 0.44 };
    if (vw <= 900) return { x: 0.53, y: 0.48 };
    return { x: 0.50, y: 0.50 };
  }

  /* ============================================================
     Sprite sheet definitions (unified 1:1 feline pixel scale)
     ============================================================ */
  const CLIPS = {
    'ledge-watch':   { src: 'assets/ledge-watch.webp',   w: 416, h: 288, cols: 9,  frames: 60,  fps: 20, ax: 216, ay: 162, flip: true },
    'ledge-brush':   { src: 'assets/ledge-brush.webp',   w: 416, h: 288, cols: 9,  frames: 60,  fps: 26, ax: 216, ay: 162, flip: true },
    'ledge-curl':    { src: 'assets/ledge-curl.webp',    w: 416, h: 288, cols: 9,  frames: 60,  fps: 26, ax: 216, ay: 162, flip: true },
    'sit-blink':     { src: 'assets/sit-blink.webp',     w: 192, h: 208, cols: 10, frames: 20,  fps: 24, ax: 93,  ay: 191 },
    'sit-tilt':      { src: 'assets/sit-tilt.webp',      w: 192, h: 208, cols: 9,  frames: 36,  fps: 30, ax: 93,  ay: 191 },
    'sit-wave':      { src: 'assets/sit-wave.webp',      w: 192, h: 208, cols: 10, frames: 40,  fps: 36, ax: 93,  ay: 191 },
    'sit-to-stand':  { src: 'assets/sit-to-stand.webp',  w: 352, h: 208, cols: 8,  frames: 46,  fps: 38, ax: 173, ay: 192 },
    'stand-to-sit':  { src: 'assets/stand-to-sit.webp',  w: 352, h: 208, cols: 8,  frames: 46,  fps: 38, ax: 173, ay: 192 },
    'walk':          { src: 'assets/walk.webp',          w: 352, h: 224, cols: 8,  frames: 32,  fps: 32, ax: 173, ay: 208 },
    // Exclusive to the second chapter. Keep the shared hero and growth films unchanged.
    'world-look':    { src: 'assets/world-look.webp',    w: 352, h: 208, cols: 9, frames: 54, ax: 173, ay: 192 },
    'world-lounge':  { src: 'assets/world-lounge.webp',  w: 416, h: 208, cols: 10, frames: 91, ax: 205, ay: 191 },
    'world-turn':    { src: 'assets/world-turn.webp',    w: 352, h: 208, cols: 10, frames: 85, ax: 173, ay: 192 },
    'world-step':    { src: 'assets/world-step.webp',    w: 352, h: 304, cols: 10, frames: 91, ax: 173, ay: 248 },
    'world-jump':    { src: 'assets/world-jump.webp',    w: 376, h: 344, cols: 10, frames: 153, ax: 188, ay: 172 },
    'world-descend': { src: 'assets/world-descend.webp', w: 344, h: 344, cols: 10, frames: 97, ax: 172, ay: 172 },
    'drop-depth':    { src: 'assets/drop-depth-v2.webp', w: 192, h: 420, cols: 11, frames: 77, fps: 60, ax: 93, ay: 400 },
    'window-jump':   { src: 'assets/window-jump.webp',   w: 456, h: 444, cols: 8,  frames: 77,  fps: 34, ax: 265, ay: 302 },
    'wash-face':     { src: 'assets/wash-face.webp',     w: 352, h: 208, cols: 8,  frames: 61,  fps: 24, ax: 173, ay: 191 },
    'sleep-side':    { src: 'assets/sleep-side.webp',    w: 400, h: 100, cols: 10, frames: 120, fps: 24, ax: 198, ay: 92 },
  };

  // Keep the shared stage and journal clips at their original scale.
  // Home sheets contain two source pixels per logical pixel. The ledge
  // sheets omit empty margins, restored when drawing on the canvas.
  const ledgeHD = { ...CLIPS['ledge-watch'], density: 2, cols: 5, crop: [704, 312, 0, 192] };
  const sitHD = { ...CLIPS['sit-blink'], density: 2, cols: 5 };
  const restHD = { w: 352, h: 160, ax: 176, ay: 127, density: 2, cols: 1, frames: 1, fps: 1 };
  Object.assign(CLIPS, {
    'home-poster': { ...CLIPS['ledge-watch'], density: 2, cols: 1, frames: 1, src: 'assets/hero/poster.webp' },
    'home-ledge': { ...ledgeHD, src: 'assets/hero/ledge.webp' },
    'home-brush': { ...ledgeHD, src: 'assets/hero/ledge-brush.webp', fps: 26 },
    'home-curl':  { ...ledgeHD, src: 'assets/hero/ledge-curl.webp', fps: 26 },
    'home-sit':   { ...sitHD, src: 'assets/hero/sit.webp' },
    'home-tilt':  { ...sitHD, src: 'assets/hero/tilt.webp', cols: 6, frames: 36, fps: 30 },
    'home-wave':  { ...sitHD, src: 'assets/hero/wave.webp', cols: 8, frames: 40, fps: 36 },
    'home-rest':  { ...restHD, src: 'assets/hero/rest.webp' },
    'home-rest-tilt': { ...restHD, src: 'assets/hero/rest-tilt.webp', cols: 4, frames: 36, fps: 22 },
  });

  const PERCH_T = {'block-a': .77, 'block-b': .30};
  const WINDOW_PAIRS = {'block-a': 'block-b', 'block-b': 'block-a'};
  const SCENE_VIGNETTE = {
    hero: {kind: 'hero'},
    'block-a': {kind:'sit'},
    'block-b': {kind:'sit'}
  };

  const cache = new Map();
  function loadImage(src) {
    if (cache.has(src)) return cache.get(src);
    const promise = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = async () => {
        if (src.startsWith('assets/hero/') && window.createImageBitmap) {
          try {
            await img.decode();
            resolve(await createImageBitmap(img));
            return;
          } catch { /* A decoded image is still drawable. */ }
        }
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
    cache.set(src, promise);
    return promise;
  }

  /* ============================================================
     Document-space perch geometry & unified sprite placement
     ============================================================ */
  const mainEl = document.getElementById('stage');
  const hero = document.getElementById('hero');
  const heroPhoto = document.getElementById('hero-photo');
  const mount = document.getElementById('cat-mount');
  const shadowEl = document.getElementById('cat-shadow');
  const reflectCanvas = document.getElementById('cat-reflect');
  const canvas = document.getElementById('cat-canvas');
  const ctx = canvas.getContext('2d');
  const hit = document.getElementById('cat-hit');

  function clamp(min, val, max) {
    return Math.max(min, Math.min(max, val));
  }

  function buildHeroLidMetrics(mainRect) {
    const rect = hero.getBoundingClientRect();
    const nw = heroPhoto.naturalWidth || SCENE.naturalW;
    const nh = heroPhoto.naturalHeight || SCENE.naturalH;
    const pos = getObjectPosition();

    const scale = Math.max(rect.width / nw, rect.height / nh);
    const rw = nw * scale;
    const rh = nh * scale;
    const ox = (rect.width - rw) * pos.x;
    const oy = (rect.height - rh) * pos.y;

    const top = rect.top - mainRect.top;
    const x1 = (rect.left - mainRect.left) + ox + rw * SCENE.lidX1;
    const x2 = (rect.left - mainRect.left) + ox + rw * SCENE.lidX2;
    const y = top + oy + rh * SCENE.lidY;
    const bezelBottomX = (rect.left - mainRect.left) + ox + rw * SCENE.bezelBottomX;
    const deskY = top + oy + rh * SCENE.deskY;
    const lidW = x2 - x1;
    const sitW = clamp(108, lidW * 0.295, 178);

    return {
      id: 'hero',
      top,
      x1,
      x2,
      y,
      bezelBottomX,
      deskY,
      bottom: (rect.bottom - mainRect.top),
      sitX: x1 + lidW * SCENE.sitT,
      ledgeX: x1 + lidW * SCENE.ledgeT,
      lidW,
      baseScale: sitW / 192,
      surface: 'hero',
    };
  }

  const perchEls = Array.from(document.querySelectorAll('[data-perch]'));

  function computePerchSitX(id, x1, x2) {
    const width = x2 - x1;
    const isNarrow = window.innerWidth <= 600;
    let t = PERCH_T[id] ?? 0.5;
    if (isNarrow) {
      t = id === 'hairline' ? 0.58 : (t > 0.5 ? 0.72 : 0.34);
    }
    const pad = Math.min(id === 'hairline' ? 110 : 72, width * 0.22);
    return clamp(x1 + pad, x1 + width * t, x2 - pad);
  }

  function getPerches() {
    // Batch ALL layout reads before any style write to avoid forced reflows
    const mainRect = mainEl.getBoundingClientRect();
    const list = [buildHeroLidMetrics(mainRect)];

    for (let i = 0; i < perchEls.length; i++) {
      const el = perchEls[i];
      const id = el.dataset.perch;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const x1 = r.left - mainRect.left;
      const x2 = r.right - mainRect.left;
      const y = r.top - mainRect.top;
      const bottom = r.bottom - mainRect.top;
      const sitX = computePerchSitX(id, x1, x2);
      list.push({
        id,
        el,
        x1,
        x2,
        y,
        bottom,
        sitX,
        ledgeX: sitX,
        surface: id === 'hairline' ? 'hairline' : (id === 'block-d' ? 'charcoal' : 'paper'),
      });
    }

    return list;
  }

  function livePerchY(p, forceMeasure = false) {
    if (!p) return state.worldY;
    if (!forceMeasure || !p.el) return p.y;
    const mainRect = mainEl.getBoundingClientRect();
    const r = p.el.getBoundingClientRect();
    if (!r.width) return p.y;
    p.y = r.top - mainRect.top;
    return p.y;
  }

  function configureCanvas(w, h) {
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  /* Ground-locked ambient occlusion contact shadow (tracks surface, softens with altitude) */
  const renderCache = { img: null, frame: -1, facing: 0, cssW: '', cssH: '', transform: '' };
  const shadowCache = { w: '', h: '', transform: '', opacity: '', surface: '' };

  function updateContactShadow(x, surfaceY, widthPx, heightPx, opacity, surface) {
    if (!shadowEl) return;
    if (opacity <= 0.01) {
      if (shadowCache.opacity !== '0') {
        shadowEl.style.opacity = '0';
        shadowCache.opacity = '0';
      }
      return;
    }
    if (surface && shadowCache.surface !== surface) {
      shadowEl.dataset.surface = surface;
      shadowCache.surface = surface;
    }
    const w = Math.max(24, widthPx);
    const h = Math.max(6, heightPx);
    const wStr = `${w.toFixed(1)}px`;
    const hStr = `${h.toFixed(1)}px`;
    const tStr = `translate3d(${(x - w * 0.5).toFixed(2)}px, ${(surfaceY - h * 0.42).toFixed(2)}px, 0)`;
    const oStr = opacity.toFixed(3);
    if (shadowCache.w !== wStr) {
      shadowEl.style.width = wStr;
      shadowCache.w = wStr;
    }
    if (shadowCache.h !== hStr) {
      shadowEl.style.height = hStr;
      shadowCache.h = hStr;
    }
    if (shadowCache.transform !== tStr) {
      shadowEl.style.transform = tStr;
      shadowCache.transform = tStr;
    }
    if (shadowCache.opacity !== oStr) {
      shadowEl.style.opacity = oStr;
      shadowCache.opacity = oStr;
    }
  }

  function hideDeskReflection() {
    if (reflectCanvas && reflectCanvas.style.opacity !== '0') {
      reflectCanvas.style.opacity = '0';
    }
  }

  function defaultShadowForClip(clipName, x, y, s, surface) {
    if (clipName === 'home-rest' || clipName === 'home-rest-tilt') {
      updateContactShadow(x, y + 1, 230 * s, 10, 0.86, surface);
    } else if (clipName === 'sleep-side') {
      updateContactShadow(x, y + 1, 250 * s, 11, 0.86, surface);
    } else if (clipName === 'home-poster' || clipName === 'home-ledge' ||
               clipName === 'home-brush' || clipName === 'home-curl' ||
               clipName === 'ledge-watch' || clipName === 'ledge-brush' || clipName === 'ledge-curl') {
      updateContactShadow(x - 4, y + 2, 136 * s, 10, 0.92, surface);
    } else if (clipName === 'walk') {
      updateContactShadow(x + 4, y + 1, 128 * s, 9, 0.84, surface);
    } else if (clipName === 'wash-face') {
      updateContactShadow(x, y + 1, 88 * s, 9, 0.86, surface);
    } else {
      updateContactShadow(x, y + 1, 86 * s, 9, 0.92, surface);
    }
  }

  function renderSprite(clip, img, frameIdx, worldX, worldY, facing, ax, ay, scaleOverride, opts) {
    const s = scaleOverride || state.baseScale || 0.68;
    const cssW = clip.w * s;
    const cssH = clip.h * s;
    const effAx = facing >= 0 ? ax : (clip.w - ax);
    const left = worldX - effAx * s;
    const top = worldY - ay * s;

    const wStr = `${cssW.toFixed(2)}px`;
    const hStr = `${cssH.toFixed(2)}px`;
    const tStr = `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0)`;
    if (renderCache.cssW !== wStr) {
      mount.style.width = wStr;
      renderCache.cssW = wStr;
    }
    if (renderCache.cssH !== hStr) {
      mount.style.height = hStr;
      renderCache.cssH = hStr;
    }
    if (renderCache.transform !== tStr) {
      mount.style.transform = tStr;
      renderCache.transform = tStr;
    }

    if (renderCache.img !== img || renderCache.frame !== frameIdx || renderCache.facing !== facing) {
      const col = frameIdx % clip.cols;
      const row = Math.floor(frameIdx / clip.cols);
      const density = clip.density || 1;
      const w = clip.w * density, h = clip.h * density;
      const [sw, sh, dx, dy] = clip.crop || [w, h, 0, 0];
      configureCanvas(w, h);
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      if (facing < 0) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      if (opts?.step) drawStepCell(img, col*clip.w, row*224, clip, opts.step);
      else ctx.drawImage(img, col * sw, row * sh, sw, sh, dx, dy, sw, sh);
      ctx.restore();
      renderCache.img = img;
      renderCache.frame = frameIdx;
      renderCache.facing = facing;
    }

    if (!opts || !opts.customShadow) {
      const p = currentPerch();
      const surf = p ? p.surface : 'hero';
      defaultShadowForClip(state.activeClipName, worldX, worldY, s, surf);
      hideDeskReflection();
    }
  }

  /* ============================================================
     Option A: Artbook "一屏一境" Cross-Dissolve State Machine
     Cross-dissolves serenely between chapters; performs unhurried
     in-scene vignettes (stroll-to-sit, wash-face, sit, curl-sleep).
     ============================================================ */
  const state = {
    heroPose: 'ledge',
    pose: 'ledge',
    mode: 'ledge', // 'sit' | 'ledge' | 'stroll' | 'wash' | 'sleep'
    perches: [],
    perchIndex: 0,
    desiredPerchIndex: 0,
    baseScale: 0.68,
    worldX: 0,
    worldY: 0,
    sitFacing: 1,
    perchOffsetX: null,
    activeClip: null,
    activeImg: null,
    activeClipName: 'ledge-watch',
    frame: 0,
    accum: 0,
    restUntil: 0,
    isReaction: false,
    reactionIndex: 0,
    washCountdown: 1,
    vignette: null, // { phase, ... }
    transitioning: false,
    lastTime: 0,
    rafId: 0,
    epoch: 0,
  };

  function currentPerch() {
    return state.perches[state.perchIndex] || state.perches[0];
  }

  function currentSceneKind() {
    const p = currentPerch();
    return (p && SCENE_VIGNETTE[p.id]?.kind) || 'sit';
  }

  function effectivePoseForPerch(idx) {
    return idx === 0 ? state.heroPose : 'sit';
  }

  function effectiveIdleFacing(clip, perch) {
    if (clip && clip.flip) return -1;
    if (perch && (perch.id === 'block-a' || perch.id === 'block-b')) {
      return state.sitFacing < 0 ? -1 : 1;
    }
    return 1;
  }

  function idleClipName() {
    if (!state.perchIndex) return 'home-' + state.pose;
    if (state.mode === 'sleep') return 'sleep-side';
    return state.pose === 'ledge' ? 'ledge-watch' : 'sit-blink';
  }

  function nextReactionName() {
    const kind = currentSceneKind();
    if (kind === 'hero') {
      if (state.pose === 'rest') return 'home-rest-tilt';
      const list = state.pose === 'ledge' ? ['home-brush', 'home-curl'] : ['home-tilt', 'home-wave'];
      const name = list[state.reactionIndex % list.length];
      state.reactionIndex += 1;
      return name;
    }
    if (kind === 'wash') {
      const list = ['wash-face', 'sit-tilt'];
      const name = list[state.reactionIndex % list.length];
      state.reactionIndex += 1;
      return name;
    }
    const list = ['sit-tilt', 'sit-wave'];
    const name = list[state.reactionIndex % list.length];
    state.reactionIndex += 1;
    return name;
  }

  function syncMountAttrs(mode, perch) {
    state.mode = mode;
    const surf = perch ? perch.surface : 'hero';
    if (mount.dataset.catMode !== mode) {
      mount.dataset.catMode = mode;
      if (mode === 'sit' && WINDOW_PAIRS[perch?.id]) setTimeout(prepareNextCrossing, 80);
    }
    if (mount.dataset.surface !== surf) mount.dataset.surface = surf;
  }

  function canCrossWindows(fromP, toP) {
    if (reducedMotion.matches || window.innerWidth <= 760) return false;
    if (!fromP || !toP || WINDOW_PAIRS[fromP.id] !== toP.id) return false;
    // Fractional CSS translations may round either edge by a hundredth.
    return fromP.x2 <= toP.x1 + .02 || toP.x2 <= fromP.x1 + .02;
  }

  let lastJumpTargetKey = null;

  function syncJumpTargets() {
    const cur = currentPerch();
    const siblingId = (!reducedMotion.matches && window.innerWidth > 760 && cur) ? WINDOW_PAIRS[cur.id] : null;
    const key = siblingId || '';
    if (lastJumpTargetKey === key) return;
    lastJumpTargetKey = key;
    for (let i = 0; i < perchEls.length; i++) {
      const el = perchEls[i];
      el.classList.toggle('is-jump-target', Boolean(siblingId && el.dataset.perch === siblingId));
    }
  }

  function restedWorldX(p) {
    if (p.id === 'hero' && (state.pose === 'ledge' || state.pose === 'rest')) return p.ledgeX;
    if ((p.id === 'block-a' || p.id === 'block-b') && state.perchOffsetX !== null) {
      const pad = Math.min(72, (p.x2 - p.x1) * 0.22);
      return clamp(p.x1 + pad, p.x1 + state.perchOffsetX, p.x2 - pad);
    }
    return p.sitX;
  }

  // Zero-reflow same-frame perch sync called during window drag / keyboard nudge
  function syncPane(perchId, x1, y, width, height) {
    if (!state.perches.length) state.perches = getPerches();
    const p = state.perches.find((item) => item.id === perchId);
    if (!p) return;
    const dx = x1 - p.x1;
    p.x1 = x1;
    p.x2 = x1 + width;
    p.y = y;
    p.bottom = y + height;
    p.sitX = computePerchSitX(perchId, p.x1, p.x2);
    p.ledgeX = p.sitX;

    // User drag owns the surface, even while an idle action winds down.
    const v = state.vignette;
    if (v?.auto) {
      if (state.perches[v.fromIdx]===p) {
        v.start += dx;
        if (v.take != null) v.take += dx;
        if (v.edge != null) v.edge += dx;
      }
      if (state.perches[v.toIdx]===p) {
        v.targetX += dx;
        if (v.land != null) v.land += dx;
        if (v.lip != null) v.lip += dx;
      }
      for (const beat of v.beats) {
        if (beat.start == null) continue;
        if (beat.phase!=='stroll' && state.perches[v.fromIdx]===p) beat.start += dx;
        if (beat.phase==='stroll' && state.perches[v.toIdx]===p) beat.start += dx;
        if (state.perches[beat.phase==='approach' ? v.fromIdx : v.toIdx]===p) beat.end += dx;
      }
      v.dy = (state.perches[v.toIdx].y-state.perches[v.fromIdx].y)/v.s;
      // If someone opens the seam beneath a supporting foot, keep the
      // cat on the supporting window instead of walking across empty air.
      if ((v.phase==='step' || v.phase==='walk') &&
          (Math.abs(v.dy)>36 || Math.abs(v.lip-v.edge)>62*v.s)) {
        finishCrossing();
        return;
      }
      stepCrossing(v, 0, performance.now());
      return;
    }
    if (currentPerch() !== p) return;
    if (state.vignette || state.transitioning) {
      state.worldY = p.y;
      return;
    }

    state.worldX = restedWorldX(p);
    state.worldY = p.y;

    if (state.activeClip && state.activeImg) {
      const clip = state.activeClip;
      const facing = effectiveIdleFacing(clip, p);
      renderSprite(clip, state.activeImg, state.frame, state.worldX, state.worldY, facing, clip.ax, clip.ay, state.baseScale);
    }
  }

  function positionAtCurrentPerch() {
    state.perches = getPerches();
    if (!state.perches.length) return;
    state.baseScale = state.perches[0].baseScale;
    state.perchIndex = clamp(0, state.perchIndex, state.perches.length - 1);
    const p = currentPerch();
    syncJumpTargets();
    if (state.vignette) {
      state.worldY = p.y;
      return;
    }

    state.pose = effectivePoseForPerch(state.perchIndex);
    state.worldX = restedWorldX(p);
    state.worldY = p.y;
    const mode = currentSceneKind() === 'sleep'
      ? 'sleep'
      : (state.activeClipName === 'wash-face' ? 'wash' : state.pose);
    syncMountAttrs(mode, p);

    if (state.activeClip && state.activeImg) {
      const clip = state.activeClip;
      const isLedge = state.pose === 'ledge';
      const scaleOverride = isLedge ? clamp(216, p.lidW * 0.58, 368) / clip.w : state.baseScale;
      const facing = effectiveIdleFacing(clip, p);
      renderSprite(clip, state.activeImg, state.frame, state.worldX, state.worldY, facing, clip.ax, clip.ay, scaleOverride);
    }
  }

  function stopLoop() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
  }

  function startLoop() {
    if (!visibleStage || state.rafId || reducedMotion.matches || document.hidden) return;
    state.lastTime = performance.now();
    state.rafId = requestAnimationFrame(tick);
  }

  function idleRestDuration() {
    if (state.mode === 'sleep' || state.pose === 'ledge') return 0; // continuous peaceful breathing / tail sway
    return 2200 + Math.random() * 1800;
  }

  function warmSprites() {
    const names = [
      'sit-tilt', 'sit-wave',
      'walk', 'sit-to-stand', 'stand-to-sit', 'wash-face',
    ];
    const run = () => names.forEach(n => loadImage(CLIPS[n].src).catch(() => {}));
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(run, { timeout: 1800 });
    } else {
      window.setTimeout(run, 900);
    }
  }

  function waitMs(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  // Only the opening shot uses the side leap. Keep the stacked-window
  // transfer independent, including its own vertical film.
  const entryFilms = ['world-descend', 'stand-to-sit'];
  let pendingDrop = null;

  // The tail passes through the headline. Mask the copy until landing
  // without overwriting the opacity controlled by the scroll sequence.
  const entryCopy = document.querySelector('.world-copy');
  function revealEntryCopy(amount) {
    if (entryCopy) entryCopy.style.filter = amount >= 1 ? '' : 'opacity(' + amount + ')';
  }
  revealEntryCopy(0);

  function endDropExit() {
    pendingDrop = null;
    mount.classList.remove('is-drop-out');
    shadowEl?.classList.remove('is-drop-out');
  }

  function cancelDropRequest() {
    if (pendingDrop === null) return;
    ++state.epoch;
    revealEntryCopy(1);
    endDropExit();
    state.transitioning = false;
    startLoop();
  }

  async function startDrop(toIdx, spec) {
    if (pendingDrop === toIdx) return;
    const token = ++state.epoch;
    pendingDrop = toIdx;
    state.transitioning = true;
    const entry = state.perchIndex === 0 && state.perches[toIdx].id === 'block-a';
    const films = entry ? entryFilms : ['drop-depth'];
    const keys = ['sit-blink', ...films];
    if (spec.kind === 'wash') keys.push('wash-face');
    // Keep the previous scene alive until decoding succeeds. An optional clip
    // can fail without leaving a blank stage or a permanently rejected cache.
    const imgs = {};
    await Promise.all(keys.map(async (key) => {
      try { imgs[key] = await prepareFilm(key); }
      catch { /* A missing optional film can settle straight into sit. */ }
    }));
    for (const key of films) preparedFilms.delete(key);
    if (token !== state.epoch) return;
    if (!imgs['sit-blink']) {
      cancelDropRequest();
      return;
    }
    stopLoop();
    const rect = mount.getBoundingClientRect();
    if (!reducedMotion.matches && rect.bottom > 0 && rect.top < innerHeight) {
      mount.classList.add('is-drop-out');
      shadowEl?.classList.add('is-drop-out');
      hideDeskReflection();
      await waitMs(105);
      if (token !== state.epoch) return;
    }
    // Start the pose clock on a presentation boundary, even after a cold decode.
    const readyAt = await new Promise(requestAnimationFrame);
    if (token !== state.epoch) return;
    state.perches = getPerches();
    const p = state.perches[toIdx];
    if (!p) {
      cancelDropRequest();
      return;
    }
    endDropExit();
    mount.classList.remove('is-fading');
    mount.classList.add('is-ready', 'is-dropping');
    state.transitioning = false;
    state.perchIndex = toIdx;
    state.baseScale = state.perches[0].baseScale;
    state.pose = 'sit';
    state.isReaction = false;
    state.accum = state.frame = 0;
    syncJumpTargets();
    hideDeskReflection();

    const py = livePerchY(p);
    if (entry) {
      const s = state.baseScale;
      const start = Math.min(innerWidth * .20, p.sitX - 215*s);
      const v = {
        kind: 'entry', phase: 'air', fromIdx: toIdx, toIdx, imgs, elapsed: 0,
        start, targetX: p.sitX, s, facing: 1,
        beats: [
          {phase: 'air', ms: clamp(310, 240 + (p.sitX-start)/s*.27, 410)},
          {phase: 'land', ms: 340},
          {phase: 'settle', ms: 640},
        ],
      };
      state.vignette = v;
      if (reducedMotion.matches || films.some(key => !imgs[key])) {
        finishVignetteAtPerch(v, p, py, readyAt);
      } else {
        syncMountAttrs('leap', p);
        stepCrossing(v, 0, readyAt);
      }
    } else {
      const room = (p.el ? p.el.getBoundingClientRect().top : py - scrollY) - 66;
      const v = {
        phase: 'drop-depth', toIdx, imgs, elapsed: 0,
        height: clamp(138, room / state.baseScale - 300, 228),
        side: p.sitX > (p.x1 + p.x2) / 2 ? -1 : 1,
      };
      state.vignette = v;
      if (reducedMotion.matches || !imgs['drop-depth']) {
        finishDepthDrop(v, p, py, performance.now());
      } else {
        state.activeClip = CLIPS['drop-depth'];
        state.activeImg = imgs['drop-depth'];
        state.activeClipName = 'drop-depth';
        syncMountAttrs('leap', p);
        drawDepthDrop(v, p, py, 0);
      }
    }
    startLoop();
    if (state.rafId) state.lastTime = readyAt;
  }

  function finishDepthDrop(v, p, py, now) {
    mount.classList.remove('is-dropping');
    mount.style.removeProperty('--drop-alpha');
    state.sitFacing = 1;
    state.perchOffsetX = null;
    finishVignetteAtPerch(v, p, py, now);
  }

  function drawDepthDrop(v, p, py, f) {
    const clip = CLIPS['drop-depth'];
    const s = state.baseScale;
    const prep = smoothstep(f / 3);
    const t = clamp(0, (f - 3) / 21, 1);
    const z = smoothstep(t);
    const height = v.height * (1 - t * t) - 4 * (1 - prep);
    const x = p.sitX + v.side * s * (10 * (1 - z) + 6 * Math.sin(Math.PI * t) ** 2);
    const y = py - s * height;
    const load = smoothstep((f - 24) / 4) * (1 - smoothstep((f - 28) / 8));
    const release = smoothstep((f - 32) / 7) * (1 - smoothstep((f - 39) / 9));
    const depth = 0.966 + 0.034 * z;
    const sx = depth * (1 + 0.016 * load - 0.005 * release);
    const sy = depth * (1 - 0.025 * load + 0.008 * release);
    state.worldX = x;
    state.worldY = y;
    state.frame = Math.min(clip.frames - 1, Math.round(f));
    renderSprite(clip, v.imgs['drop-depth'], state.frame, x, y, 1, clip.ax, clip.ay, s, { customShadow: true });
    // renderSprite has set translate3d. Keep the layout size and canvas pixels fixed.
    mount.style.transform += ' scale(' + sx.toFixed(5) + ',' + sy.toFixed(5) + ')';
    renderCache.transform = '';
    mount.style.setProperty('--drop-alpha', String(0.12 + 0.88 * prep));

    const near = 1 - clamp(0, height / v.height, 1);
    const seated = smoothstep((f - 28) / 28);
    const wash = !!v.imgs['wash-face'];
    const width = 138 - 48 * near + 9 * load - (wash ? 2 : 4) * seated;
    const alpha = 0.025 + 0.815 * near ** 2 + 0.09 * load + (wash ? 0.02 : 0.08) * seated;
    updateContactShadow(x, py + 1, width * s, 9 + 5 * (1 - near), alpha, p.surface);
  }

  function settleReducedDrop() {
    const v = state.vignette;
    if (!v) return;
    if (v.phase === 'drop-depth') {
      const p = currentPerch();
      finishDepthDrop(v, p, livePerchY(p, true), performance.now());
      return;
    }
    if (typeof v.toIdx === 'number' && state.perches[v.toIdx]) {
      state.perchIndex = v.toIdx;
      const p = state.perches[v.toIdx];
      finishVignetteAtPerch(v, p, p.y, performance.now());
    }
  }

  function stepDepthDrop(v, p, dt, now) {
    const py = livePerchY(p, true);
    // Integrate time, not RAF count. Bound long stalls without slowing 30 Hz screens.
    const clip = CLIPS['drop-depth'];
    // A first texture upload may cost a refresh. Preserve the first reaching paw.
    v.elapsed += Math.min(dt, v.elapsed === 0 ? 1000 / clip.fps : 40);
    const f = v.elapsed * clip.fps / 1000;
    const end = clip.frames + (v.imgs['wash-face'] ? 7 : 0);
    if ((f >= end && state.frame === clip.frames - 1) || reducedMotion.matches) finishDepthDrop(v, p, py, now);
    else drawDepthDrop(v, p, py, f);
  }

  /* ============================================================
     Transition Router:
     - Side-by-side desktop windows -> continuous walk, supported step or jump
     - Hero to photo -> side leap, forepaw contact, recovery and sit
     - Home is already in position when the camera reveals the lid.
     - Other chapter changes -> velvety cross-dissolve
     ============================================================ */
  function transitionToPerch(toIdx) {
    state.perches = getPerches();
    if (!state.perches[toIdx]) return;
    if (toIdx === state.perchIndex && !state.transitioning && !state.vignette) return;

    const fromP = state.perches[state.perchIndex];
    const toP = state.perches[toIdx];
    if (canCrossWindows(fromP, toP) && !state.transitioning && !state.vignette && state.mode !== 'sleep') {
      playWindowAction(state.perchIndex, toIdx);
    } else {
      crossDissolveToScene(toIdx, { fromAbove: toIdx > state.perchIndex });
    }
  }

  // Stacked mobile windows use the depth drop on the way down and
  // a dissolve on the way back. Home is handled by openingStage.show.
  async function crossDissolveToScene(toIdx, { fromAbove }) {
    const p = state.perches[toIdx];
    if (fromAbove) return startDrop(toIdx, SCENE_VIGNETTE[p.id] || {kind:'sit'});
    const token = ++state.epoch;
    state.transitioning = true;
    mount.classList.add('is-fading');
    updateContactShadow(0, 0, 0, 0, 0, p.surface);
    await waitMs(320);
    if (token === state.epoch) window.openingStage.show(toIdx, true);
  }

  /* ============================================================
     #world. Distances in sprite pixels, measured from the two inside edges.
     The step film has independent supports at x=255 and x=380. Its origin
     travels from x=185 to 445. Leave room for the toes and rounded corners.
     ============================================================ */
  const STEP_X = [[0,0],[24,3],[30,10],[36,32],[42,56],[46,75],[50,95],[54,126],[58,155],[60,171],[62,191],[66,217],[70,234],[74,243],[82,255],[90,260]];
  // Centroids of the native 60 Hz films. The repacked cells are centred on
  // their own silhouette. Interpolate position at display time, independently
  // of which discrete pose is drawn. Never blend consecutive silhouettes.
  const PUSH = [[0,-3.2,-58],[40,4,-57],[48,7,-58],[54,13,-67],[58,19,-78.5],[62,28,-94.4],[66,44,-117.6],[69,58.7,-139.7]];
  const CATCH = [[93,-116.5,-34.2],[94,-116,-36.5],[98,-96,-45.4],[104,-74,-54],[110,-56,-58],[120,-32,-60],[130,-16,-60.5],[140,-6.5,-60],[152,-3.2,-58]];
  const LOWER = [[0,-3.2,-58],[14,0,-52],[28,4.5,-47],[34,9,-46.5],[38,14,-46],[42,35,-43],[46,61,-39],[48,72,-34.7]];
  const ABSORB = [[59,-54,-137],[62,-46,-121.5],[66,-36,-108],[70,-30,-93],[74,-17,-79],[80,-10,-66],[88,-5,-62],[96,-3.2,-58]];

  function track(keys, f, axis = 1) {
    let i = 1;
    while (i < keys.length - 1 && keys[i][0] < f) i++;
    const a = keys[i-1], b = keys[i];
    return a[axis] + (b[axis] - a[axis]) * clamp(0, (f-a[0]) / (b[0]-a[0]), 1);
  }

  function crossingPlan(from, to, s) {
    const facing = to.x1 > from.x1 ? 1 : -1;
    const edge = facing > 0 ? from.x2 : from.x1;
    const lip = facing > 0 ? to.x1 : to.x2;
    const gap = Math.max(0, (lip-edge)*facing/s);
    const dy = (to.y-from.y)/s;
    const kind = gap <= 16 && Math.abs(dy) <= 7 ? 'walk'
      : gap <= 62 && Math.abs(dy) <= 36 ? 'step' : 'jump';
    const down = dy >= 114;
    const film = kind === 'jump' ? (down ? 'world-descend' : 'world-jump')
      : kind === 'step' ? 'world-step' : 'walk';
    const start = state.worldX;
    // Reserve extra horizontal travel on a tall, close-set pair. Don't
    // backpedal to get a run-up on a short ledge.
    const room = (edge-start)*facing/s;
    const close = 1 - smoothstep(gap/125);
    const inset = kind === 'step' ? 130-gap/2 : down ? 89 : 93+26*close;
    const exit = kind === 'step' ? 130-gap/2 : down ? 100 : 108+34*close;
    let take = edge-facing*Math.min(room,inset)*s;
    let land = lip+facing*exit*s;
    // On tall, narrow desktops the sitting point can be closer to the
    // seam than the first step cell. Fit the lead-in before paw contact.
    const stepLead = kind === 'step' ? Math.max(0, inset-room) : 0;
    if (kind === 'jump' && Math.abs(take-start) < 38*s) take = start;
    const rest = (to.sitX-land)*facing;
    if (kind === 'jump' && rest > 0 && rest < 38*s) land = to.sitX;
    const targetX = kind === 'walk' || rest >= 0 ? to.sitX : land;
    const air = down ? clamp(155, 132+gap*.34+Math.max(0,dy-150)*.23, 315)
                     : clamp(228, 198+gap*.37+Math.abs(dy)*.21, 414);
    return {kind, film, down, facing, start, edge, lip, take, land, targetX, gap, dy, air, stepLead, s};
  }

  // One walk cadence for all distances. Only the launch, flight and
  // landing use the faster, distance-dependent spring clock.
  function crossingBeats(v) {
    const beats = [];
    const add = (phase, ms, params) => beats.push({phase, ms, ...params});
    add('rise', 590);
    if (v.prevFacing !== v.facing) add('turn', 765);
    function walk(phase, start, end) {
      const length = Math.abs(end-start)/v.s;
      if (length < 1) return;
      const cycles = Math.max(1, Math.round(length/80));
      add(phase, Math.max(480*cycles, 1000*length/155)+100, {start, end, cycles});
    }
    if (v.kind === 'walk') {
      walk('walk', v.start, v.targetX);
    } else {
      walk('approach', v.start, v.take);
      if (v.auto && v.kind!=='step') add('look', between(1060,1440));
      if (v.kind==='jump') {
        add('push', v.down ? 260 : 345);
        add('air', v.air);
        add('land', v.down ? 300 : 375);
      } else if (v.kind==='step') {
        add('step', 1100);
      }
      if (v.kind!=='wander') walk('stroll', v.land, v.targetX);
    }
    add('settle', 640);
    return beats;
  }

  // Cruise at a steady cadence. Only the first and last fraction of a
  // stride accelerate, even on a long walk across both windows.
  function walkProgress(t, ms) {
    const ramp = Math.min(.23, 130/ms);
    const distance = t<ramp ? .5*t*t/ramp
      : t>1-ramp ? 1-ramp-.5*(1-t)*(1-t)/ramp : t-ramp*.5;
    return distance/(1-ramp);
  }

  // Only count time that the reader actually spends with the two windows.
  // The first visit hints at the interaction. Later choices have no fixed loop.
  const idle = { active:false, age:0, due:0, first:0, last:'', cooldown:0, handled:false };
  const between = (lo, hi) => lo + Math.random()*(hi-lo);

  function restartIdle() {
    idle.age = idle.first = 0;
    idle.due = idle.handled ? between(4700, 6800) : between(2200, 3100);
    idle.last = '';
  }

  function setWorldActive(active) {
    if (idle.active === active) return;
    idle.active = active;
    restartIdle();
  }

  function nextIdleAction() {
    const p = currentPerch(), s = state.baseScale;
    const other = state.perches[3-state.perchIndex];
    const canVisit = !idle.cooldown && canCrossWindows(p, other) &&
      Math.abs(other.y-p.y) < 340*s &&
      Math.max(other.x1-p.x2,p.x1-other.x2) < 510*s;
    let action;
    switch (idle.first++) {
      case 0:
        action = 'tilt';
        idle.due = idle.age + between(3900, 4700);
        break;
      case 1:
        // The approach already includes a walk and a look over the edge.
        action = canVisit && (!idle.handled || Math.random() < .25) ? 'visit' : 'wander';
        idle.due = idle.age + between(10000, 12500);
        break;
      case 2:
        action = Math.random() < .55 ? 'lounge' : 'wash';
        idle.due = idle.age + between(19400, 25900);
        break;
      default: {
        const choices = ['wander','tilt','wash','lounge'];
        if (canVisit) choices.push('visit');
        const pool = choices.filter(k => k !== idle.last);
        action = pool[Math.floor(Math.random()*pool.length)];
        idle.due = idle.age + between(12400, 21800) + (action==='lounge' ? 8000 : 0);
      }
    }
    idle.last = action;
    return action;
  }

  function idlePlan(action) {
    const p = currentPerch(), s = state.baseScale, start = state.worldX;
    const facing = state.sitFacing;
    if (action === 'wander') {
      // Start towards the other window when there is room. Leave enough
      // ledge to place the paws, and finish on a complete walking cycle.
      const right = (p.x2-start)/s-110, left = (start-p.x1)/s-110;
      const d = p.id==='block-a' && right>=76 ? 1
        : p.id==='block-b' && left>=76 ? -1 : right>left ? 1 : -1;
      const room = d>0 ? right : left;
      if (room>=74) {
        const stride = room>=160 && Math.random()<.45 ? 160 : Math.min(room,80);
        const take = start+d*stride*s;
        return {kind:'wander', start, take, targetX:take, facing:d, s, film:'world-look'};
      }
      action = 'wash';
    }
    // The extended paws and tail need more space than a seated pose.
    const room = Math.min(start-p.x1,p.x2-start)/s;
    if (action==='lounge' && room<155) action='wash';
    const film = action==='lounge' ? 'world-lounge' : action==='wash' ? 'wash-face' : 'sit-tilt';
    const beats = action==='lounge'
      ? [{phase:'lower',ms:1640},{phase:'rest',ms:between(6300,11500)},{phase:'up',ms:1360}]
      : [{phase:action,ms:action==='wash' ? 2580 : 1490}];
    return {kind:action, start, targetX:start, facing, s, film, beats};
  }

  function tickWorldIdle(dt) {
    if (!idle.active || !visibleStage || reducedMotion.matches || !WINDOW_PAIRS[currentPerch()?.id]) return;
    idle.cooldown = Math.max(0,idle.cooldown-dt);
    // Give the reader a full quiet interval after their own crossing or tap.
    if (state.isReaction || (state.vignette && !state.vignette.auto) ||
        (state.transitioning && !pendingCrossing?.auto)) return;
    idle.age += dt;
    if (idle.age < idle.due || state.vignette || state.transitioning ||
        state.mode!=='sit' || !state.activeImg) return;
    const action = nextIdleAction();
    const from = state.perchIndex;
    if (action==='visit') {
      idle.cooldown = between(55000,85000);
      playWindowAction(from,3-from,true);
    } else {
      playWindowAction(from,from,true,idlePlan(action));
    }
  }

  // Input can take over before decoding finishes. Once a paw has left
  // the ledge, keep the current contact or landing rather than teleporting.
  function worldInput() {
    if (!state.perchIndex) return;
    idle.handled = true;
    restartIdle();
    if (pendingCrossing?.auto) {
      ++state.epoch;
      pendingCrossing = null;
      state.transitioning = false;
    }
    const v = state.vignette;
    if (!v?.auto) return;
    v.nextPane = null;
    if (v.kind==='lounge') {
      if (v.phase==='rest') v.beats[0].ms = v.elapsed;
      else if (v.phase==='lower') v.beats = v.beats.filter(b=>b.phase!=='rest');
    }
    if (['rise','turn','approach','look'].includes(v.phase)) {
      v.toIdx = v.fromIdx;
      v.targetX = v.phase==='approach' || v.phase==='look' ? v.take : v.start;
      if (v.phase==='rise') v.facing = v.prevFacing;
      v.beats = [v.beats[0], {phase:'settle',ms:620}];
    }
  }

  function drawQuietBeat(v, p, t, shadow) {
    const x = v.targetX;
    if (v.phase==='look') {
      drawCrossing(v,'world-look',53*t,v.take,p.y);
      shadow(v.take+v.facing*5*v.s,p);
      return;
    }
    if (v.kind==='lounge') {
      const f = v.phase==='lower' ? 52*t : v.phase==='up' ? 52+38*t : 52;
      const spread = smoothstep((f-7)/24)*(1-smoothstep((f-70)/15));
      const pad = track([[0,0],[15,0],[23,5],[31,4],[64,4],[70,10],[78,4],[86,0]],f);
      drawCrossing(v,v.film,f,x,p.y+pad*v.s);
      shadow(x,p,86+148*spread,.92-.06*spread);
    } else {
      drawCrossing(v,v.film,t*(CLIPS[v.film].frames-1),x,p.y);
      shadow(x,p,86,.92);
    }
  }

  // Safari and Chrome can defer rasterising a decoded WebP until the first drawImage,
  // causing a long frame right at push-off. Prepare only the next likely
  // film and turn while seated. Release references as the route changes.
  const preparedFilms = new Map();
  function prepareFilm(key) {
    if (preparedFilms.has(key)) return preparedFilms.get(key);
    const src = CLIPS[key].src;
    const task = loadImage(src);
    const ready = task.then(async img => {
      if (img.decode) await img.decode();
      if (!window.createImageBitmap) return img;
      return createImageBitmap(img).catch(() => img);
    }).catch(err => {
      if (cache.get(src) === task) cache.delete(src);
      if (preparedFilms.get(key) === ready) preparedFilms.delete(key);
      throw err;
    });
    preparedFilms.set(key, ready);
    return ready;
  }

  function prepareNextCrossing() {
    if (state.vignette || state.transitioning || !visibleStage) return;
    const from = currentPerch(), to = state.perches[3-state.perchIndex];
    if (!canCrossWindows(from, to)) return;
    const v = crossingPlan(from, to, state.baseScale);
    if (v.film !== 'walk') prepareFilm(v.film).catch(() => {});
    if (v.facing !== state.sitFacing) prepareFilm('world-turn').catch(() => {});
  }

  let pendingCrossing = null;
  async function playWindowAction(fromIdx, toIdx, auto = false, plan = null) {
    const from = state.perches[fromIdx], to = state.perches[toIdx];
    const v = plan || crossingPlan(from, to, state.baseScale);
    v.auto = auto;
    v.fromIdx = fromIdx;
    v.toIdx = toIdx;
    v.prevFacing = state.sitFacing;
    v.beats ??= crossingBeats(v);
    v.elapsed = 0;
    v.phase = v.beats[0].phase;
    v.imgs = {};
    pendingCrossing = v;
    const token = ++state.epoch;
    state.transitioning = true;
    state.isReaction = false;
    const required = new Set([v.film,'sit-blink']);
    if (v.phase==='rise') {
      for (const key of ['sit-to-stand','walk','stand-to-sit']) required.add(key);
      if (v.auto && v.kind==='jump') required.add('world-look');
    }
    if (v.prevFacing !== v.facing) required.add('world-turn');
    try {
      await Promise.all([...required].map(async key => {
        v.imgs[key] = await prepareFilm(key);
      }));
    } catch {
      if (token === state.epoch) finishCrossing();
      return;
    }
    // Do not charge the last raster/decode refresh to the first rise pose.
    await new Promise(requestAnimationFrame);
    if (token !== state.epoch) return;
    preparedFilms.clear();
    pendingCrossing = null;
    state.transitioning = false;
    state.vignette = v;
    state.frame = state.accum = 0;
    state.lastTime = performance.now();
    syncMountAttrs(v.phase==='rise' ? 'stroll' : v.kind==='lounge' ? 'rest' : 'sit', from);
    hideDeskReflection();
    stepCrossing(v, 0, state.lastTime);
    startLoop();
  }

  // On chapter handoff, resize or motion preference change the next scene
  // must read the seated mount, never a frozen flight cell or a stale decode.
  function finishCrossing(keepPosition = false) {
    const v = pendingCrossing || state.vignette;
    if (keepPosition && v?.phase === 'drop-depth') {
      settleReducedDrop();
      return;
    }
    if (!v?.kind || !v.beats) return;
    if (pendingCrossing) {
      pendingCrossing = null;
      if (v.auto || keepPosition) {
        state.epoch++;
        state.transitioning = false;
      } else window.openingStage.show(v.toIdx, true);
      return;
    }
    // The portrait starts at the paws, even halfway along a window edge.
    if (keepPosition) {
      const p = currentPerch();
      v.targetX = clamp(p.x1+32, state.worldX, p.x2-32);
      finishVignetteAtPerch(v, p, p.y, performance.now());
      return;
    }
    // An interrupted, uncommitted stroll stays on the window in view.
    if (v.auto && !['air','land'].includes(v.phase)) v.toIdx = state.perchIndex;
    const p = state.perches[v.toIdx];
    state.perchIndex = v.toIdx;
    v.targetX = v.auto && !['air','land','push','step'].includes(v.phase)
      ? clamp(p.x1+72*v.s,state.worldX,p.x2-72*v.s) : p.sitX;
    finishVignetteAtPerch(v, p, p.y, performance.now());
  }

  function drawCrossing(v, name, frame, x, y, direction = v.facing, step = null) {
    const c = CLIPS[name];
    state.activeClipName = name;
    state.activeClip = c;
    state.activeImg = v.imgs[name];
    state.frame = clamp(0, Math.round(frame), c.frames-1);
    state.worldX = x;
    state.worldY = y;
    renderSprite(c, state.activeImg, state.frame, x, y, direction, c.ax, c.ay, v.s, {customShadow:true, step});
  }

  // One film, two live heights. Apply the residual pitch only between the
  // supporting paws. Group columns with the same offset to draw each pixel
  // exactly once, including when the canvas is mirrored.
  function drawStepCell(img, sx, sy, c, step) {
    const {dy, travel, f} = step;
    const reach = smoothstep((f-31)/10), follow = smoothstep((f-59)/9);
    let left = 0, offset = 0;
    for (let x=0; x<=c.w; x++) {
      const weight = reach*smoothstep((x+12+travel-268)/94);
      const shift = Math.round(dy*(weight+(1-weight)*follow));
      if (x === 0) offset = shift;
      if (shift === offset && x < c.w) continue;
      ctx.drawImage(img,sx+left,sy,x-left,224,left,40+offset,x-left,224);
      offset = shift;
      left = x;
    }
  }

  // At a step the fore and hind shadows coexist, each on its own surface.
  let farShadow;
  function supportShadow(v, a, b, x, front, rear) {
    if (!farShadow) {
      farShadow = document.createElement('div');
      farShadow.className = 'cat-shadow';
      farShadow.dataset.surface = b.surface;
      shadowEl.after(farShadow);
    }
    const {s, facing:d} = v;
    const nearX = x+d*5*s;
    const left = d*Math.min(d*nearX, d*v.edge-24*s);
    const right = d*Math.max(d*nearX, d*v.lip+24*s);
    const width = (54+66*rear)*s;
    updateContactShadow(left,a.y+1,(120-66*front)*s,9,.86*(1-.35*front)*(1-rear),a.surface);
    farShadow.style.width = width+'px';
    farShadow.style.height = '9px';
    farShadow.style.transform = 'translate3d('+(right-width/2)+'px,'+(b.y-2.78)+'px,0)';
    farShadow.style.opacity = front*(.55+.31*rear);
  }

  // Silhouette-centred descent cells. Frame 58 is the first forepaw
  // contact. Keep the same toe depth as stand-to-sit while the hips lower.
  const ENTRY_LAND = [[58,-65,-145],[59,-54,-137],[62,-40,-121],[66,-29,-108],
    [70,-21,-93],[74,-14,-79],[80,-8,-66],[88,-5,-62],[96,-3.2,-58]];

  function drawEntry(v, p, t, shadow) {
    const {s, targetX} = v;
    const [contact, dx, dy] = ENTRY_LAND[0];
    if (v.phase === 'air') {
      const reach = targetX + dx*s;
      const x = v.start + (reach-v.start)*t;
      // Constant horizontal velocity and a shallow apex at the start.
      // A raised photo window leaves less clearance below the header.
      const height = clamp(24*s, p.y + dy*s - 90*s - 68, 112*s);
      const y = p.y + dy*s - height*(1-t*t + .22*t*(1-t));
      drawCrossing(v,'world-descend',40+(contact-40)*t,x,y);
      mount.style.setProperty('--drop-alpha', String(smoothstep(t/.18)));
      shadow(targetX+33*s,p,56,.59*smoothstep((t-.73)/.27));
    } else {
      revealEntryCopy(smoothstep((t-.4)/.6));
      syncMountAttrs('stroll',p);
      const f = track([[0,58],[.5,72],[.78,81],[1,96]],t);
      const plant = smoothstep(t/.62);
      drawCrossing(v,'world-descend',f,targetX+s*track(ENTRY_LAND,f),p.y+s*track(ENTRY_LAND,f,2));
      shadow(targetX+(33-28*plant)*s,p,56+64*plant,.59+.27*plant);
    }
  }

  function stepCrossing(v, dt, now) {
    const a = state.perches[v.fromIdx], b = state.perches[v.toIdx];
    const {s, facing:d} = v;
    v.elapsed += Math.min(dt, 48);
    while (v.beats.length && v.elapsed >= v.beats[0].ms) {
      v.elapsed -= v.beats.shift().ms;
    }
    const beat = v.beats[0];
    if (!beat) {
      state.perchIndex = v.toIdx;
      finishVignetteAtPerch(v,b,b.y,now);
      if (v.nextPane && !b.el.closest('.world')?.inert) window.openingStage.show(v.nextPane);
      return;
    }
    const phase = v.phase = beat.phase;
    const t = v.elapsed/beat.ms;
    const shadow = (x,p,w=120,opacity=.86) => {
      if (farShadow) farShadow.style.opacity = 0;
      updateContactShadow(x,p.y+1,w*s,9,opacity,p.surface);
    };
    const landed = () => {
      state.perchIndex = v.toIdx;
      state.sitFacing = d;
    };
    if (v.kind === 'entry' && phase !== 'settle') {
      drawEntry(v, b, t, shadow);
    } else if (['look','tilt','wash','lower','rest','up'].includes(phase)) {
      drawQuietBeat(v, a, t, shadow);
    } else if (phase === 'rise' || phase === 'settle') {
      const rise = phase === 'rise';
      if (v.kind === 'entry') revealEntryCopy(1);
      const p = rise ? a : b, x = rise ? v.start : v.targetX;
      const facing = rise ? v.prevFacing : d;
      const f = track(rise ? [[0,0],[.19,12],[.81,34],[1,45]]
                          : [[0,0],[.22,12],[.8,34],[1,45]],t);
      const stand = smoothstep(((rise ? f : 45-f)-10)/23);
      drawCrossing(v,rise ? 'sit-to-stand' : 'stand-to-sit',f,x,p.y,facing);
      shadow(x+facing*5*s*stand,p,86+34*stand,.92-.06*stand);
    } else if (phase === 'turn') {
      drawCrossing(v,'world-turn',84*t,v.start-v.prevFacing*6*s*t,a.y,v.prevFacing);
      shadow(v.start+v.prevFacing*5*s*(1-2*t),a,120-28*Math.sin(Math.PI*t));
    } else if (phase === 'step') {
      const f = track([[0,0],[.075,25],[.25,37],[.445,47],[.72,61],[.9,73],[1,90]],t);
      const travel = track(STEP_X,f);
      const x = v.take+d*(travel-v.stepLead*smoothstep(travel/70))*s;
      drawCrossing(v,v.film,f,x,a.y,d,{dy:v.dy, travel:track(STEP_X,Math.round(f)), f:Math.round(f)});
      supportShadow(v,a,b,x,smoothstep((f-36)/9),smoothstep((f-56)/12));
      if (f >= 54) landed();
    } else if (phase === 'push' || phase === 'air' || phase === 'land') {
      const push = v.down ? LOWER : PUSH, catchKeys = v.down ? ABSORB : CATCH;
      const last = push[push.length-1], first = catchKeys[0];
      const x0 = v.take+d*s*last[1], x1 = v.land+d*s*first[1];
      const y0 = a.y+s*last[2], y1 = b.y+s*first[2];
      let f,x,y;
      if (phase === 'push') {
        f = track(v.down ? [[0,0],[.31,28],[.53,36],[1,48]]
                         : [[0,0],[.23,36],[.46,51],[.72,61],[1,69]],t);
        x = v.take+d*s*track(push,f);
        y = a.y+s*track(push,f,2);
        const load = smoothstep((t-.48)/.52);
        shadow(v.take+d*s*(5+load*(v.down ? 4 : 7)),a,120-61*load,.86-.4*load);
      } else if (phase === 'air') {
        syncMountAttrs('leap',a);
        f = last[0]+(first[0]-last[0])*t;
        // A parabola through both measured contacts. The apex moves with
        // height difference, so a descent takes longer after its peak.
        const clearance = v.down ? 9+v.gap*.04 : 19+v.gap*.082;
        const top = Math.min(y0,y1)-s*Math.min(64,clearance);
        const k = Math.sqrt(y0-top)*(1-t)-Math.sqrt(y1-top)*t;
        x = x0+(x1-x0)*t;
        y = top+k*k;
        if (t < .5) shadow(v.take+d*12*s,a,59,.46*(1-smoothstep(t/.22)));
        else shadow(v.land+d*33*s,b,56,.59*smoothstep((t-.76)/.24));
      } else {
        landed();
        syncMountAttrs('stroll',b);
        f = track(v.down ? [[0,59],[.52,72],[.8,81],[1,96]]
                         : [[0,93],[.37,106],[.7,122],[1,152]],t);
        x = v.land+d*s*track(catchKeys,f);
        y = b.y+s*track(catchKeys,f,2);
        const plant = smoothstep(t/.62);
        shadow(v.land+d*s*(33-28*plant),b,56+64*plant,.59+.27*plant);
      }
      drawCrossing(v,v.film,f,x,y);
    } else {
      // One continuous stride clock through a level seam. Fit whole gait
      // cycles to the run so rise, takeoff, recovery and sit meet pose zero.
      const through = phase === 'walk', run = phase === 'approach';
      const u = walkProgress(t, beat.ms);
      const x = beat.start+(beat.end-beat.start)*u;
      const p = run ? a : b;
      const dist = d*(x-(v.edge+v.lip)/2)/s;
      const y = through ? a.y+(b.y-a.y)*smoothstep((dist+48)/96) : p.y;
      drawCrossing(v,'walk',Math.round(u*beat.cycles*32)%32,x,y);
      if (through) {
        supportShadow(v,a,b,x,smoothstep((dist+68)/51),smoothstep((dist+8)/61));
        if (dist >= 0) landed();
      } else shadow(x+d*5*s,p);
    }
  }

  /* ============================================================
     Unified Graceful Vignette Runner
     Phases: drop-depth | window crossing beats
     ============================================================ */
  function finishVignetteAtPerch(v, p, py, now) {
    const s = state.baseScale;
    const spec = SCENE_VIGNETTE[p.id] || { kind: 'sit' };
    const isHeroLedge = p.id === 'hero' && state.heroPose === 'ledge' && v.imgs['ledge-watch'];
    const isWorldPane = p.id === 'block-a' || p.id === 'block-b';
    if (v.kind === 'entry') {
      revealEntryCopy(1);
      mount.classList.remove('is-dropping');
      mount.style.removeProperty('--drop-alpha');
    }
    if (v.beats && farShadow) farShadow.style.opacity = 0;
    const settleFacing = isWorldPane && v.facing ? (v.facing < 0 ? -1 : 1) : 1;
    state.vignette = null;
    state.frame = 0;
    state.accum = 0;
    state.pose = isHeroLedge ? 'ledge' : 'sit';
    state.sitFacing = settleFacing;
    const settledX = isHeroLedge ? p.ledgeX : (v.targetX ?? p.sitX);
    state.worldX = settledX;
    state.worldY = py;
    state.perchOffsetX = isWorldPane && Math.abs(settledX - p.sitX) > 1 ? (settledX - p.x1) : null;

    if (isHeroLedge) {
      const ledgeClip = CLIPS['ledge-watch'];
      state.activeClip = ledgeClip;
      state.activeImg = v.imgs['ledge-watch'];
      state.activeClipName = 'ledge-watch';
      state.restUntil = now + 1150;
      syncMountAttrs('ledge', p);
      const scaleOverride = clamp(216, p.lidW * 0.58, 368) / ledgeClip.w;
      renderSprite(ledgeClip, v.imgs['ledge-watch'], 0, state.worldX, state.worldY, ledgeClip.flip ? -1 : 1, ledgeClip.ax, ledgeClip.ay, scaleOverride);
    } else if (spec.kind === 'wash' && v.imgs['wash-face']) {
      const washClip = CLIPS['wash-face'];
      state.activeClip = washClip;
      state.activeImg = v.imgs['wash-face'];
      state.activeClipName = 'wash-face';
      state.isReaction = true;
      state.washCountdown = 1;
      state.restUntil = 0;
      syncMountAttrs('wash', p);
      renderSprite(washClip, v.imgs['wash-face'], 0, state.worldX, state.worldY, settleFacing, washClip.ax, washClip.ay, s);
    } else {
      const sitClip = CLIPS['sit-blink'];
      state.activeClip = sitClip;
      state.activeImg = v.imgs['sit-blink'];
      state.activeClipName = 'sit-blink';
      state.restUntil = now + 1150;
      syncMountAttrs('sit', p);
      renderSprite(sitClip, v.imgs['sit-blink'], 0, state.worldX, state.worldY, settleFacing, sitClip.ax, sitClip.ay, s);
    }
    syncJumpTargets();
  }

  function smoothstep(t) {
    const u = clamp(0, t, 1);
    return u * u * (3 - 2 * u);
  }

  function stepVignette(dt, now) {
    const v = state.vignette;
    if (v.phase === 'drop-depth') stepDepthDrop(v, currentPerch(), dt, now);
    else if (v.beats) stepCrossing(v, dt, now);
  }

  function tick(now) {
    state.rafId = 0;
    if (reducedMotion.matches) settleReducedDrop();
    if (reducedMotion.matches || document.hidden) return;
    const dt = Math.min(80, Math.max(0, now - state.lastTime));
    state.lastTime = now;

    tickWorldIdle(dt);
    if (state.vignette) {
      stepVignette(dt, now);
      state.rafId = requestAnimationFrame(tick);
      return;
    }

    const clip = state.activeClip;
    const img = state.activeImg;
    const p = currentPerch();
    if (clip && img && p) {
      const liveY = livePerchY(p);
      const yMoved = Math.abs(liveY - state.worldY) > 0.2;
      if (yMoved) state.worldY = liveY;

      const isLedge = state.pose === 'ledge';
      const scaleOverride = isLedge ? clamp(216, p.lidW * 0.58, 368) / clip.w : state.baseScale;
      const facing = effectiveIdleFacing(clip, p);

      if (state.mode === 'sleep') {
        // Continuous serene breathing loop on the 1px hairline
        const frameMs = 1000 / clip.fps;
        state.accum += dt;
        while (state.accum >= frameMs) {
          state.accum -= frameMs;
          state.frame = (state.frame + 1) % clip.frames;
        }
        renderSprite(clip, img, state.frame, state.worldX, state.worldY, 1, clip.ax, clip.ay, state.baseScale);
      } else if (!state.isReaction && now < state.restUntil) {
        if (state.frame !== 0 || yMoved) {
          state.frame = 0;
          renderSprite(clip, img, 0, state.worldX, state.worldY, facing, clip.ax, clip.ay, scaleOverride);
        }
      } else {
        const frameMs = 1000 / clip.fps;
        state.accum += dt;
        while (state.accum >= frameMs) {
          state.accum -= frameMs;
          state.frame += 1;
          if (state.frame >= clip.frames) {
            state.frame = 0;
            if (state.isReaction) {
              state.isReaction = false;
              const idleName = idleClipName();
              const idleClip = CLIPS[idleName];
              const cached = cache.get(idleClip.src);
              state.restUntil = now + idleRestDuration();
              if (cached) {
                const token = state.epoch;
                cached.then((idleImg) => {
                  if (token !== state.epoch || state.vignette) return;
                  state.activeClip = idleClip;
                  state.activeImg = idleImg;
                  state.activeClipName = idleName;
                  syncMountAttrs(state.pose, p);
                  renderSprite(idleClip, idleImg, 0, state.worldX, state.worldY, effectiveIdleFacing(idleClip, p), idleClip.ax, idleClip.ay, scaleOverride);
                }).catch(() => {});
              }
            } else {
              // On Block B (wash scene), gently wash her face again after a couple calm blinks
              if (currentSceneKind() === 'wash' && state.washCountdown > 0) {
                state.washCountdown -= 1;
                if (state.washCountdown === 0) {
                  state.washCountdown = 2;
                  const washClip = CLIPS['wash-face'];
                  const washCached = cache.get(washClip.src);
                  if (washCached) {
                    const token = state.epoch;
                    washCached.then((washImg) => {
                      if (token !== state.epoch || state.vignette || state.isReaction) return;
                      state.isReaction = true;
                      state.activeClip = washClip;
                      state.activeImg = washImg;
                      state.activeClipName = 'wash-face';
                      state.frame = 0;
                      state.accum = 0;
                      syncMountAttrs('wash', p);
                    }).catch(() => {});
                  }
                }
              }
              state.restUntil = now + idleRestDuration();
            }
            break;
          }
        }
        renderSprite(state.activeClip, state.activeImg, state.frame, state.worldX, state.worldY, effectiveIdleFacing(state.activeClip, p), state.activeClip.ax, state.activeClip.ay, scaleOverride);
      }
    }

    state.rafId = requestAnimationFrame(tick);
  }

  async function applyPose() {
    const next = 'ledge';
    state.heroPose = next;
    root.dataset.pose = next;

    if (state.perchIndex !== 0 || state.transitioning) return;

    state.pose = next;
    state.epoch += 1;
    state.isReaction = false;
    state.vignette = null;
    state.frame = 0;
    state.accum = 0;
    state.restUntil = 0;

    state.perches = getPerches();
    if (state.perches.length) state.baseScale = state.perches[0].baseScale;
    const p = currentPerch();
    if (!p) return;
    state.worldX = p.ledgeX;
    state.worldY = p.y;
    syncMountAttrs(next, p);

    const token = state.epoch;
    // A small full-resolution still covers the first paint and reduced
    // motion. Both use the same anchor and resize path as the moving sheet.
    const poster = loadImage(CLIPS['home-poster'].src);
    for (const name of ['home-sit', 'home-rest']) loadImage(CLIPS[name].src).catch(() => {});
    try {
      const img = await poster;
      if (token !== state.epoch) return;
      state.activeClipName = 'home-poster';
      state.activeClip = CLIPS['home-poster'];
      state.activeImg = img;
      positionAtCurrentPerch();
      mount.classList.add('is-ready');
    } catch (_) {}

    if (reducedMotion.matches) return;
    try {
      const ledge = loadImage(CLIPS['home-ledge'].src);
      // Let the browser prepare the first descent while the poster is up.
      for (const key of entryFilms) prepareFilm(key).catch(() => {});
      const sheet = await ledge;
      if (token !== state.epoch) return;
      state.activeClip = CLIPS['home-ledge'];
      state.activeImg = sheet;
      state.activeClipName = 'home-ledge';
      positionAtCurrentPerch();
      mount.classList.add('is-ready');
      startLoop();
      warmSprites();
    } catch (_) {}
  }

  async function triggerReaction() {
    if (reducedMotion.matches || state.isReaction || state.vignette || state.transitioning || state.mode === 'sleep') return;
    const token = state.epoch;
    const name = nextReactionName();
    const clip = CLIPS[name];
    const p = currentPerch();
    if (!p) return;
    try {
      const img = await loadImage(clip.src);
      if (token !== state.epoch || state.vignette) return;
      state.isReaction = true;
      state.activeClip = clip;
      state.activeImg = img;
      state.activeClipName = name;
      state.frame = 0;
      state.accum = 0;
      if (name === 'wash-face') syncMountAttrs('wash', p);
      const scaleOverride = state.pose === 'ledge' ? clamp(216, p.lidW * 0.58, 368) / clip.w : state.baseScale;
      renderSprite(clip, img, 0, state.worldX, state.worldY, effectiveIdleFacing(clip, p), clip.ax, clip.ay, scaleOverride);
      startLoop();
    } catch (_) {}
  }

  hit.addEventListener('click', () => {
    worldInput();
    triggerReaction();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      restartIdle();
      stopLoop();
    } else {
      startLoop();
    }
  });

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      restartIdle();
      stopLoop();
      finishCrossing();
      settleReducedDrop();
    } else {
      startLoop();
    }
    syncJumpTargets();
  });

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(positionAtCurrentPerch);
    ro.observe(hero);
    ro.observe(mainEl);
  }
  window.addEventListener('resize', positionAtCurrentPerch, { passive: true });
  heroPhoto.addEventListener('load', positionAtCurrentPerch);

  // The opening is sticky. Its two window edges and the laptop share local coordinates.
  let visibleStage = true;
  window.openingStage = {
    state: () => ({
      index: state.perchIndex, facing: state.sitFacing, pose: state.pose, phase: state.vignette?.phase,
      pending: state.transitioning, mode: state.mode, id: currentPerch()?.id,
      automatic: Boolean((pendingCrossing || state.vignette)?.auto), crossing: state.vignette?.kind, clip: state.activeClipName, frame: state.frame
    }),
    setWorldActive,
    worldInput,
    show(index, immediate = false, homePose = 'sit') {
      if (index && !immediate && state.vignette?.auto) {
        worldInput();
        state.vignette.nextPane = index;
        return;
      }
      if (pendingCrossing || state.vignette?.beats) finishCrossing();
      if (!index) preparedFilms.clear();
      if (!index && pendingDrop !== null) cancelDropRequest();
      if (state.perchIndex === index && !state.transitioning && !state.vignette) return;
      state.desiredPerchIndex = index;
      if (!index) {
        state.sitFacing = 1;
        state.perchOffsetX = null;
      }
      if (!index || immediate || reducedMotion.matches) {
        stopLoop();
        revealEntryCopy(index ? 1 : 0);
        endDropExit();
        const token = ++state.epoch;
        state.perchIndex = index;
        if (!index) {
          state.heroPose = homePose;
          root.dataset.pose = homePose;
        }
        state.sitFacing = 1;
        state.perchOffsetX = null;
        state.transitioning = state.isReaction = false;
        state.vignette = null;
        state.frame = state.accum = 0;
        const homeName = reducedMotion.matches && state.heroPose === 'ledge' ? 'home-poster' : 'home-' + state.heroPose;
        const name = index ? 'sit-blink' : homeName;
        state.activeClipName = name;
        state.activeClip = CLIPS[name];
        state.activeImg = null;
        if (!index) state.restUntil = performance.now() + 1500;
        mount.classList.remove('is-dropping','is-fading');
        mount.style.removeProperty('--drop-alpha');
        hideDeskReflection();
        positionAtCurrentPerch();
        loadImage(CLIPS[name].src).then(img => {
          if (state.epoch !== token) return;
          state.activeImg = img;
          mount.classList.add('is-ready');
          positionAtCurrentPerch();
          startLoop();
        });
      } else transitionToPerch(index);
    },
    finishCrossing,
    align: positionAtCurrentPerch,
    syncPane,
    visible(value) {
      if (visibleStage === value) return;
      visibleStage = value;
      if (value) startLoop();
      else {
        preparedFilms.clear();
        stopLoop();
      }
    }
  };

  /* ============================================================
     5-locale i18n with KINTO-style top-right globe popover
     ============================================================ */
  const I18N = {
    'zh-Hans': {
      htmlLang: 'zh-CN',
      code: '简',
      pageTitle: 'DeskMew — 你的桌面，住进了一只猫',
      pageDesc: '她叫茸茸，一只安静的索马里猫。不催促，也不打扰，只是顺着光影挑一处合心意的高处坐下。',
      brandAria: 'DeskMew 首页',
      navAria: '主导航',
      navWorld: '小世界',
      navDaily: '日常',
      navGrowth: '成长',
      navGet: '获取',
      langAria: '切换语言',
      heroAlt: '安静的日系室内，拉丝不锈钢桌面上放着一台打开的银色笔记本电脑与半杯琥珀色手冲咖啡，背景是柔和的浅灰抹灰墙与透光亚麻纱帘',
      catAria: '轻点茸茸打招呼',
      heroTitle: '你的桌面，<br>住进了一只猫。',
      heroTag: '茸茸 · 住在 Mac 里',
      worldTitle: '她叫茸茸，一只安静的索马里猫。',
      worldSub: '不催促，也不打扰。只是顺着光影，挑一处合心意的高处坐下。',
      blockAAlt: '雨后明亮素白的房间，浅木方窗望向平静海面，左侧白纱垂落',
      blockATitle: '哪里有边沿，哪里就是她的窗台。',
      blockANote: '高处安静，所以她喜欢待在那里。',
      blockBTitle: '你忙你的，她晒她的太阳。',
      blockBBody: '你专注时，她在视线一角理毛打盹；偶尔抬头，她刚好也在看你。',
      blockCAlt: '柔和自然光下的浅灰亚麻窗帘褶皱与抹灰墙面细节',
      blockCTitle: '她有自己的小脾气和时间表。',
      blockCNote: '困了就蜷起，听见动静就歪头，开心时轻轻挥一下爪子。',
      blockDTitle: '给日常，留一个小小的角落。',
      blockDBody: '她会自己走进去。',
      hairlineTitle: '不喧哗，只是安静地陪你过完今天。',
      hairlineSub: '没有窗口的时候，一条细线也够她打个盹。',
      footNote: 'DeskMew · 茸茸的数字日常。',
      getCta: '获取 DeskMew',
      growthTitle: '成长手记',
    },
    'zh-Hant': {
      htmlLang: 'zh-TW',
      code: '繁',
      pageTitle: 'DeskMew — 你的桌面，住進了一隻貓',
      pageDesc: '她叫茸茸，一隻安靜的索馬利貓。不催促，也不打擾，只是順著光影挑一處合心意的高處坐下。',
      brandAria: 'DeskMew 首頁',
      navAria: '主導覽',
      navWorld: '小世界',
      navDaily: '日常',
      navGrowth: '成長',
      navGet: '取得',
      langAria: '切換語言',
      heroAlt: '安靜的日系室內，髮絲紋不鏽鋼桌面上放著一台打開的銀色筆記型電腦與半杯琥珀色手沖咖啡，背景是柔和的淺灰抹灰牆與透光亞麻紗簾',
      catAria: '輕點茸茸打招呼',
      heroTitle: '你的桌面，<br>住進了一隻貓。',
      heroTag: '茸茸 · 住在 Mac 裡',
      worldTitle: '她叫茸茸，一隻安靜的索馬利貓。',
      worldSub: '不催促，也不打擾。只是順著光影，挑一處合心意的高處坐下。',
      blockAAlt: '雨後明亮素白的房間，淺木方窗望向平靜海面，左側白紗垂落',
      blockATitle: '哪裡有邊沿，哪裡就是她的窗台。',
      blockANote: '高處安靜，所以她喜歡待在那裡。',
      blockBTitle: '你忙你的，她曬她的太陽。',
      blockBBody: '你專注時，她在視線一角理毛打盹；偶爾抬頭，她剛好也在看你。',
      blockCAlt: '柔和自然光下的淺灰亞麻窗簾褶皺與抹灰牆面細節',
      blockCTitle: '她有自己的小脾氣和時間表。',
      blockCNote: '睏了就蜷起，聽見動靜就歪頭，開心時輕輕揮一下爪子。',
      blockDTitle: '給日常，留一個小小的角落。',
      blockDBody: '她會自己走進去。',
      hairlineTitle: '不喧嘩，只是安靜地陪你過完今天。',
      hairlineSub: '沒有視窗的時候，一條細線也夠她打個盹。',
      footNote: 'DeskMew · 茸茸的數位日常。',
      getCta: '取得 DeskMew',
      growthTitle: '成長手記',
    },
    ja: {
      htmlLang: 'ja',
      code: 'JP',
      pageTitle: 'DeskMew — デスクトップに、猫が住みついた。',
      pageDesc: '名前はロンロン。急かすことも、邪魔をすることもなく、光の届く静かな場所を選んで腰を下ろすソマリ猫です。',
      brandAria: 'DeskMew ホーム',
      navAria: 'メインナビゲーション',
      navWorld: '小さな世界',
      navDaily: '日々のこと',
      navGrowth: '成長',
      navGet: '入手',
      langAria: '言語を切り替え',
      heroAlt: '静かな室内、ヘアライン仕上げのステンレス机に開かれたシルバーのノートPCと琥珀色のハンドドリップコーヒー。背景に柔らかな塗り壁と透けるリネンカーテン',
      catAria: 'ロンロンをそっとクリック',
      heroTitle: 'デスクトップに、<br>猫が住みついた。',
      heroTag: 'ロンロン · Macの片隅に',
      worldTitle: '名前はロンロン、静かなソマリ猫。',
      worldSub: '急かすことも、邪魔をすることもなく。ただ光に沿って、心地よい高い場所を見つけて座ります。',
      blockAAlt: '雨上がりの白い部屋。淡い木の窓から穏やかな海が見える',
      blockATitle: '縁があれば、そこが窓辺になる。',
      blockANote: '高いところは静かだから、彼女はそこにいるのが好き。',
      blockBTitle: 'あなたは仕事、彼女はひなたぼっこ。',
      blockBBody: '集中しているあいだ、視界のすみで毛づくろい。ふと顔を上げると、ちょうど目が合います。',
      blockCAlt: '柔らかな自然光を受けるリネンカーテンのひだと塗り壁',
      blockCTitle: '彼女には、彼女の時間割がある。',
      blockCNote: '眠くなれば丸くなり、気配がすれば首をかしげ、機嫌がいいと小さく前足を振ります。',
      blockDTitle: '毎日に、小さな居場所をひとつ。',
      blockDBody: 'あとは、彼女のほうから入ってきます。',
      hairlineTitle: '騒がしくなく、ただ静かに今日をともに。',
      hairlineSub: '窓のない余白でも、一本の線があれば、そこで眠れる。',
      footNote: 'DeskMew · ロンロンと過ごす日々のこと。',
      getCta: 'DeskMew を入手',
      growthTitle: '成長の記録',
    },
    ko: {
      htmlLang: 'ko',
      code: 'KR',
      pageTitle: 'DeskMew — 당신의 데스크톱에 고양이가 살아요',
      pageDesc: '이름은 룽룽. 재촉하지도 방해하지도 않은 채, 빛이 머무는 높은 자리에 조용히 앉아 있는 소말리 고양이예요.',
      brandAria: 'DeskMew 홈',
      navAria: '주 메뉴',
      navWorld: '작은 세계',
      navDaily: '일상',
      navGrowth: '성장',
      navGet: '받기',
      langAria: '언어 선택',
      heroAlt: '조용한 실내, 스테인리스 테이블 위에 놓인 실버 노트북과 호박빛 핸드드립 커피 반 잔, 햇살이 스미는 린넨 커튼',
      catAria: '룽룽에게 인사하기',
      heroTitle: '당신의 데스크톱에<br>고양이가 살아요.',
      heroTag: '룽룽 · Mac 안에 살아요',
      worldTitle: '이름은 룽룽, 조용한 소말리 고양이.',
      worldSub: '재촉하지도, 방해하지도 않아요. 그저 빛을 따라 마음에 드는 높은 자리에 앉아 있을 뿐.',
      blockAAlt: '비 갠 하얀 방, 옅은 나무 창 너머로 잔잔한 바다가 보인다',
      blockATitle: '가장자리가 있는 곳이면, 어디든 그녀의 창가.',
      blockANote: '높은 곳은 고요해서, 룽룽은 그 자리에 머무는 걸 좋아해요.',
      blockBTitle: '당신은 일을 하고, 룽룽은 햇볕을 쬐어요.',
      blockBBody: '집중하는 사이 시선 한쪽에서 그루밍을 하다, 문득 고개를 들면 마주 보고 있어요.',
      blockCAlt: '부드러운 자연광이 닿은 린넨 커튼과 회벽 디테일',
      blockCTitle: '룽룽에겐 자기만의 시간표가 있어요.',
      blockCNote: '졸리면 몸을 말고, 소리가 들리면 고개를 갸웃하고, 기분이 좋으면 가볍게 앞발을 흔들어요.',
      blockDTitle: '일상 한켠에 작은 자리를 비워 두세요.',
      blockDBody: '그녀가 스스로 걸어 들어올 거예요.',
      hairlineTitle: '요란하지 않게, 그저 조용히 오늘을 함께합니다.',
      hairlineSub: '창이 없는 여백에도, 가는 선 하나면 낮잠 자기에 충분합니다.',
      footNote: 'DeskMew · 룽룽의 조용한 일상.',
      getCta: 'DeskMew 받기',
      growthTitle: '성장 일기',
    },
    en: {
      htmlLang: 'en',
      code: 'EN',
      pageTitle: 'DeskMew — A cat now lives on your desktop',
      pageDesc: 'Meet RongRong, a quiet Somali cat who follows the light and settles wherever there is a calm edge.',
      brandAria: 'DeskMew Home',
      navAria: 'Primary navigation',
      navWorld: 'World',
      navDaily: 'Daily',
      navGrowth: 'Journal',
      navGet: 'Get',
      langAria: 'Choose language',
      heroAlt: 'Quiet minimalist interior with an open silver laptop and half a glass of warm amber pour-over coffee on a brushed steel table before sunlit sheer linen curtains',
      catAria: 'Click RongRong to say hello',
      heroTitle: 'A cat now lives<br>on your desktop.',
      heroTag: 'RongRong · On your Mac',
      worldTitle: 'Meet RongRong, a quiet Somali cat.',
      worldSub: 'Never hurrying, never interrupting — only following the light to a high, comfortable place to sit.',
      blockAAlt: 'Bright pale plaster room with a square wooden window overlooking a calm misty sea',
      blockATitle: 'Wherever there is an edge, she finds a windowsill.',
      blockANote: 'It is quiet up high, so she likes to stay there.',
      blockBTitle: 'You stay in your flow. She keeps the sunlight.',
      blockBBody: 'While you focus, she grooms and naps at the edge of view; look up, and she is already looking back.',
      blockCAlt: 'Soft natural daylight across pale grey linen curtain folds and plaster wall',
      blockCTitle: 'She keeps her own quiet schedule.',
      blockCNote: 'Curling up when sleepy, tilting her head at a sound, lifting a soft paw when pleased.',
      blockDTitle: 'Leave a small corner in your day.',
      blockDBody: 'She will walk right in.',
      hairlineTitle: 'Never loud. Just quietly here until the day ends.',
      hairlineSub: 'Even where there is no window, a single quiet line is enough for a nap.',
      footNote: 'DeskMew · Quiet moments with RongRong.',
      getCta: 'Get DeskMew',
      growthTitle: 'Growth Journal',
    },
  };

  function normalizeLang(raw) {
    if (!raw) return null;
    const s = String(raw).trim().toLowerCase().replace('_', '-');
    if (s === 'zh-hant' || s === 'zh-tw' || s === 'zh-hk' || s === 'zh-mo') return 'zh-Hant';
    if (s === 'zh' || s === 'zh-hans' || s === 'zh-cn' || s === 'zh-sg') return 'zh-Hans';
    if (s.startsWith('ja') || s === 'jp') return 'ja';
    if (s.startsWith('ko') || s === 'kr') return 'ko';
    if (s.startsWith('en')) return 'en';
    return null;
  }

  let currentLang = 'zh-Hans';
  const metaDesc = document.querySelector('meta[name="description"]');
  const langCodeEl = document.getElementById('lang-code');
  const langPicker = document.getElementById('lang-picker');
  const langTrigger = document.getElementById('lang-trigger');
  const langMenu = document.getElementById('lang-menu');

  function setLangMenuOpen(open) {
    langTrigger.setAttribute('aria-expanded', String(open));
    langMenu.hidden = !open;
  }

  langTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    setLangMenuOpen(langMenu.hidden);
  });

  document.addEventListener('click', (e) => {
    if (!langMenu.hidden && !langPicker.contains(e.target)) {
      setLangMenuOpen(false);
    }
  });

  function applyLang(lang, persist) {
    const key = normalizeLang(lang) || 'zh-Hans';
    const dict = I18N[key] || I18N['zh-Hans'];
    currentLang = key;
    root.setAttribute('lang', dict.htmlLang);
    root.dataset.lang = key;
    document.title = dict.pageTitle;
    document.querySelector('meta[property="og:title"]').content = dict.pageTitle;
    document.querySelector('meta[property="og:description"]').content = dict.pageDesc;
    if (metaDesc) metaDesc.setAttribute('content', dict.pageDesc);
    if (langCodeEl) langCodeEl.textContent = dict.code;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.dataset.i18n;
      if (dict[k] !== undefined) el.textContent = dict[k];
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const k = el.dataset.i18nHtml;
      if (dict[k] !== undefined) el.innerHTML = dict[k];
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const k = el.dataset.i18nAria;
      if (dict[k] !== undefined) el.setAttribute('aria-label', dict[k]);
    });
    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const k = el.dataset.i18nAlt;
      if (dict[k] !== undefined) el.setAttribute('alt', dict[k]);
    });

    document.querySelectorAll('[data-set-lang]').forEach((btn) => {
      btn.setAttribute('aria-checked', String(btn.dataset.setLang === key));
    });

    if (persist) {
      const url = new URL(location.href);
      if (url.searchParams.has('lang') && url.protocol !== 'file:') {
        url.searchParams.set('lang', key);
        history.replaceState(history.state, '', url);
      }
      try { localStorage.setItem('deskmew-lang', key); } catch (_) {}
    }
    positionAtCurrentPerch();
  }

  document.querySelectorAll('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyLang(btn.dataset.setLang, true);
      setLangMenuOpen(false);
    });
  });

  function detectInitialLang() {
    try {
      const qp = new URLSearchParams(window.location.search).get('lang');
      if (qp && normalizeLang(qp)) return normalizeLang(qp);
      const saved = localStorage.getItem('deskmew-lang');
      if (saved && normalizeLang(saved)) return normalizeLang(saved);
    } catch (_) {}
    return normalizeLang(navigator.language) || 'en';
  }

  /* ============================================================
     Growth journal with focus restore & Escape
     ============================================================ */
  const growthModal = document.getElementById('growth-modal');
  let lastFocus = null;
  let closingJournal = false;

  function openJournal() {
    if (growthModal.open) return;
    setLangMenuOpen(false);
    lastFocus = document.activeElement;
    growthModal.hidden = false;
    document.body.style.overflow = 'hidden';
    const frame = document.createElement('iframe');
    frame.title = I18N[currentLang].growthTitle;
    frame.inert = true;
    frame.src = 'journal/index.html?lang=' + currentLang;
    growthModal.append(frame);
    growthModal.showModal();
  }

  async function closeJournal() {
    if (!growthModal.open || closingJournal) return;
    closingJournal = true;
    growthModal.firstElementChild.inert = true;
    if (!reducedMotion.matches) {
      const exit = growthModal.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 380, easing: 'ease-in-out'
      });
      await exit.finished.catch(() => {});
    }
    growthModal.close();
    growthModal.replaceChildren();
    growthModal.hidden = true;
    closingJournal = false;
    document.body.style.overflow = '';
    lastFocus?.focus({ preventScroll: true });
  }

  growthModal.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeJournal();
  });

  window.addEventListener('message', (event) => {
    const frame = growthModal.firstElementChild;
    if (closingJournal || !growthModal.open || event.source !== frame?.contentWindow) return;
    if (event.data?.type === 'journal-ready') {
      frame.classList.add('is-ready');
      frame.inert = false;
      frame.focus({ preventScroll: true });
    }
    if (event.data?.type === 'journal-close') closeJournal();
    if (event.data?.type === 'journal-lang' && Object.hasOwn(I18N, event.data.lang)) {
      applyLang(event.data.lang, true);
    }
  });

  document.querySelectorAll('[data-open-growth]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      openJournal();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!langMenu.hidden) {
        setLangMenuOpen(false);
        langTrigger.focus();
      } else if (growthModal.open) {
        closeJournal();
      }
    }
  });

  /* Boot */
  applyLang(detectInitialLang(), false);
  applyPose(state.pose);
})();
