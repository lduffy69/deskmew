(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b,v));
  function ease(t, start, end) {
    const f = clamp((t - start) / (end - start));
    return f*f*(3-2*f);
  }
  const opening = $('.opening'), ending = $('.ending'), frame = $('#stage');
  const stage = window.openingStage, photo = $('#hero-photo'), cat = $('#cat-stage');
  const world = $('.world'), home = $('.home'), rest = $('.rest');
  const hero = $('#hero'), header = $('.site-header');
  const getLink = $('.header-cta');
  const worldLink = $('.site-nav [href="#world"]'), dailyLink = $('.site-nav [href="#meet"]');
  let currentLink = null;
  function markChapter(link) {
    if (link === currentLink) return;
    currentLink?.removeAttribute('aria-current');
    link?.setAttribute('aria-current','location');
    currentLink = link;
  }
  const overlays = all('.hero-overlay,.hero-scrim-top,.hero-scrim-bottom');
  const dailyMark = $('#daily'), downloadMark = $('#download');
  const windowsEl = $('.windows'), worldCopy = $('.world-copy');
  const panes = all('.pane');
  const activeDrags = new Set();
  function cancelAllDrags() {
    activeDrags.forEach(fn => fn());
  }
  let homePose = 'ledge', visitedWorld = false;
  let side = 'hero', lastY = scrollY, queued = false;

  // Move the centre of the photographed display to the centre of the viewport.
  // Derive its scale from the cover crop, including the mobile focal point.
  function camera() {
    const w = hero.clientWidth, h = hero.clientHeight, H = frame.clientHeight;
    const unit = Math.max(w / 1600, h / 1000);
    const [px,py] = getComputedStyle(photo).objectPosition.split(' ').map(v=>parseFloat(v)/100);
    const x = (w-unit*1600)*px + unit*844;
    const y = (h-unit*1000)*py + unit*608;
    const zoom = Math.max(w/(unit*470),H/(unit*278));
    return (progress, a) => {
      const z = 1 + (zoom-1)*progress;
      const occupy = ease(a,.38,.65);
      const winScale = Math.min(1,z*unit*Math.min(472/w,288/H));
      const tx = (x-w*.5)*(1-progress)*(1-occupy);
      const ty = ((y-H*.5)*(1-progress)-.08*H*winScale)*(1-occupy);
      windowsEl.style.transform = a>=.65?'none':
        'translate('+tx+'px,'+ty+'px) scale('+(winScale+(1-winScale)*occupy)+')';
      return 'translate3d('+(progress*(w/2-x) + x*(1-z))+'px,'+
        (progress*(H/2-y) + y*(1-z))+'px,0) scale('+z+')';
    };
  }
  const near = window.createNearScene(frame, motion);
  const worldMark = $('#world'), meetMark = $('#meet'), playMark = $('#play');
  const finale = window.createEnding(home, motion, requestUpdate);
  let lens = camera();
  let directDownload = location.hash === '#download';
  // While navigating, feed the same renderer a virtual scroll position. Leave
  // the real viewport at the origin until land() so Back restores the origin.
  let ride = null;
  function update() {
    queued = false;
    // Batch ALL layout reads before any style/attribute writes to avoid forced reflows.
    const openRect = opening.getBoundingClientRect();
    const openSpan = worldMark.offsetTop;
    const meetAt = meetMark.offsetTop;
    const y = ride ? ride.y : -openRect.top;
    // Only a through journey from the laptop bypasses the live windows.
    const passing = ride?.dest === meetMark && !ride.fromWorld;
    const close = clamp((y-openSpan)/(meetAt-openSpan));
    const playAt = playMark.offsetTop, dailyAt = dailyMark.offsetTop;
    const play = clamp((y-meetAt)/(playAt-meetAt));
    const nap = clamp((y-playAt)/(dailyAt-playAt));
    const tail = clamp((y-dailyAt)/(downloadMark.offsetTop-dailyAt));
    const vh = innerHeight;
    const hasOpenModal = Boolean($('.modal:not([hidden])'));

    const raw = openSpan > 0 ? clamp(y / openSpan) : 0;
    const reduced = motion.matches;
    const a = reduced ? +(raw >= .5) : raw;
    const quiet = reduced ? +(nap>=.5) : ease(nap,.09,.92);
    const fast = Math.abs(lastY - scrollY) > vh * .55;
    lastY = scrollY;
    const zone = openRect.bottom;
    const visible = zone > 0 && !hasOpenModal;
    if ((a < .65 || close > .1) && activeDrags.size) cancelAllDrags();

    stage.setWorldActive(visible && !ride?.fromWorld && !passing && !reduced && raw >= .8 && close <= .015 && !activeDrags.size);
    // Let the live cat stay in front until the close-up backdrop is opaque.
    // The same side-rest frame is available at both resolutions.
    const current = stage.state();
    const resting = current.clip==='world-lounge' && current.frame>=26 && current.frame<=65;
    cat.classList.toggle('owns-sill',close>.015 && close<.17);
    if (a < .64 || (close >= .17 && !resting)) stage.finishCrossing(ride?.fromWorld);
    stage.visible(visible && close < .42 && !(resting && close>=.17));
    const transform = lens(ease(a,.025,.82),a);
    photo.style.transform = transform;
    overlays.forEach(el => el.style.opacity = 1-ease(a,.03,.34));
    world.style.opacity = ease(a,.21,.42);
    world.style.setProperty('--wash',ease(a,.43,.72));
    worldCopy.style.opacity = passing ? 0 : ease(a,.57,.86);
    const solid = a>.18;
    header.classList.toggle('is-solid',solid);
    if (raw > .8) visitedWorld = true;
    if (a >= (passing ? .57 : .68) && side === 'hero') {
      side='world';
      stage.show(1, passing || reduced || fast || zone<=0 || (location.hash==='#world' && raw>.95));
    } else if (a < .5 && side === 'world') {
      cancelAllDrags();
      side='hero';
      // Seat her while the cat is hidden in both shots, before the lid comes back into view.
      if (visitedWorld) homePose = homePose === 'sit' ? 'rest' : 'sit';
      visitedWorld = false;
      stage.show(0, true, homePose);
    }
    const inHero = stage.state().index === 0;
    cat.style.transform = inHero ? transform : 'none';
    cat.style.opacity = inHero ? 1-ease(a,.265,.425) : passing ? ease(a,.62,.84) : ease(a,.64,.73);
    hero.inert = a>.55;
    world.inert = passing || a<.65 || close>.1;
    cat.inert = passing || (inHero ? a>.27 : a<.71 || close>.1);
    ending.style.opacity = quiet;
    ending.inert = quiet<.45;
    rest.style.opacity = ease(quiet,.45,1);
    // Keep the original sleep animation alive until the new shot covers it.
    if (home.hidden || tail>.32) home.classList.remove('nav-exit');
    const covered = finale.update(tail, directDownload, visible);
    // Follow the actual dissolve, including a direct link or a reversed scroll.
    // The shared close-up, play and nap scenes are one entry in the navigation.
    const inDaily = close >= (reduced ? .5 : .65);
    markChapter(covered || a < .65 ? null : inDaily ? dailyLink : passing ? null : worldLink);
    const hideGet = !solid || covered;
    if (getLink.inert !== hideGet) getLink.inert = hideGet;
    if (tail>.32 || location.hash!=='#download') directDownload=false;
    near.update(close, play, visible, stage.state(), resting, quiet, covered ? 1 : 0);
  }
  function requestUpdate() {
    if (!queued) {queued=true;requestAnimationFrame(update)}
  }
  // A decoded sprite can change the perch after the last scroll event.
  new MutationObserver(requestUpdate).observe($('#cat-mount'),{
    attributes:true,attributeFilter:['data-surface','data-cat-mode']
  });
  addEventListener('scroll', requestUpdate, {passive:true});
  addEventListener('resize', ()=>{
    cancelAllDrags();
    panes.forEach(el=>el.style.translate='');
    lens=camera(); stage.align(); stage.finishCrossing(); requestUpdate();
  });
  addEventListener('blur', cancelAllDrags);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && activeDrags.size) {
      e.preventDefault();
      cancelAllDrags();
    }
  });
  motion.addEventListener('change',requestUpdate);
  all('.modal').forEach(el=>new MutationObserver(requestUpdate).observe(el,{attributes:true,attributeFilter:['hidden']}));
  // Only commit the last choice. A skipped view transition can still run its
  // update callback, so invalidate the pending jump before releasing its snapshot.
  let pendingJump = null, dissolve = null;
  function releaseSnapshot() {
    dissolve = null;
    document.documentElement.classList.remove('fade-stage');
  }
  function stopRide(handoff) {
    const jump = ride;
    ride = null;
    pendingJump = null;
    frame.classList.remove('passing');
    cancelAnimationFrame(jump.raf);
    if (handoff) {
      // A wheel, touch, Escape or another link takes over at the shown frame.
      scrollTo({top:jump.y,behavior:'instant'});
      update();
    }
  }
  function pushIn(jump) {
    const daily = jump.dest === meetMark;
    const start = performance.now();
    const fromWorld = jump.fromWorld;
    const remaining = (meetMark.offsetTop-jump.from)/(meetMark.offsetTop-worldMark.offsetTop);
    // near.update owns the easing and measures the actual occupied pane.
    const duration = fromWorld ? 820*clamp(remaining,.30,1.20) : daily ? 1100 : 840;
    let held = 0, previous = start;
    ride = jump;
    jump.y = jump.from;
    frame.classList.toggle('passing',daily && !fromWorld);
    function step(now) {
      if (ride !== jump) return;
      // Do not change the lens origin while paws are between two surfaces.
      // Waiting is bounded and cancellable, and the cat keeps her own clock.
      if (fromWorld && held < 1050) {
        const {phase,frame:pose} = stage.state();
        if (['push','air','land','step'].includes(phase) || (phase==='drop-depth' && pose<48)) {
          held += now-previous;
        }
      }
      previous = now;
      const t = clamp((now-start-held)/duration);
      if (t>=1) {
        stopRide(false);
        land(jump);
        return;
      }
      const worldY = worldMark.offsetTop;
      if (fromWorld) {
        jump.y = jump.from + (meetMark.offsetTop-jump.from)*t;
      } else if (!daily) {
        jump.y = jump.from + (worldY-jump.from)*t;
      } else {
        // The two lenses already ease at their ends. Shorten only the still
        // interval between the laptop zoom (.82) and portrait zoom (.17).
        const seam = worldY + .17*(meetMark.offsetTop-worldY);
        const edge = worldY*.82;
        jump.y = t < .43 ? jump.from + (edge-jump.from)*t/.43
          : t < .54 ? edge + (seam-edge)*(t-.43)/.11
          : seam + (meetMark.offsetTop-seam)*(t-.54)/.46;
      }
      update();
      jump.raf = requestAnimationFrame(step);
    }
    jump.raf = requestAnimationFrame(step);
  }
  function interruptJump(event) {
    if (ride) {
      const restore = ['popstate','hashchange','pagehide','change','scroll'].includes(event?.type);
      stopRide(!restore);
      if (restore) requestUpdate();
      return;
    }
    if (!pendingJump && !dissolve) return;
    clearTimeout(pendingJump?.timer);
    pendingJump = null;
    dissolve?.skipTransition();
    releaseSnapshot();
  }
  function land({link, dest, keyboard}) {
    if (location.hash!==link.hash) history.pushState(null,'',link.hash);
    directDownload = link === getLink ? 'parcel' : dest === downloadMark;
    if (!directDownload && !home.hidden) home.classList.add('nav-exit');
    dest.scrollIntoView({behavior:'instant',block:'start'});
    update();
    const target = dest===downloadMark ? $('.ship') : dest===worldMark ? $('.photo-pane')
      : keyboard && dest===meetMark ? $('#meet-title') : keyboard ? $('.brand') : null;
    target?.focus({preventScroll:true});
  }
  // Older WebKit has no view snapshots. Fade against the same cool paper
  // as the opening scene, leaving the header and native scroll responsive.
  function fadeBetween(jump) {
    let animation = frame.animate({opacity:[1,0]}, {duration:155,easing:'ease-in',fill:'forwards'});
    const transition = {skipTransition:()=>animation.cancel()};
    dissolve = transition;
    animation.onfinish = ()=>{
      if (pendingJump !== jump) return;
      pendingJump = null;
      land(jump);
      animation.cancel();
      animation = frame.animate({opacity:[0,1]}, {duration:280,easing:'ease-out'});
      animation.onfinish = ()=>{if (dissolve === transition) releaseSnapshot()};
    };
  }
  function navigate(jump) {
    interruptJump();
    const here = Math.abs(jump.dest.getBoundingClientRect().top) < 1;
    if (here || motion.matches) return land(jump);

    pendingJump = jump;
    jump.from = scrollY;
    const fromHero = jump.from < .18*worldMark.offsetTop;
    jump.fromWorld = jump.dest===meetMark && jump.from >= .65*worldMark.offsetTop && jump.from < meetMark.offsetTop;
    if (jump.fromWorld || (fromHero && (jump.dest===worldMark || jump.dest===meetMark))) {
      return pushIn(jump);
    }
    // Prepare the stage before capture. Include the full page if the footer is visible.
    if (document.startViewTransition && frame.getBoundingClientRect().top >= -1) {
      document.documentElement.classList.add('fade-stage');
    }
    // Coalesce quick taps before taking a snapshot or adding a history entry.
    jump.timer = setTimeout(()=>{
      if (!document.startViewTransition) return fadeBetween(jump);
      const transition = document.startViewTransition(()=>{
        if (pendingJump !== jump) return;
        pendingJump = null;
        land(jump);
      });
      dissolve = transition;
      transition.ready.catch(()=>{}); // Expected when interrupted before capture.
      transition.finished.finally(()=>{
        if (dissolve === transition) releaseSnapshot();
      });
    }, 85);
  }
  for (const type of ['wheel','touchmove','popstate','hashchange','pagehide']) {
    addEventListener(type, interruptJump, {passive:true});
  }
  addEventListener('scroll', event=>{
    if (pendingJump && pendingJump.from !== scrollY) interruptJump(event);
  }, {passive:true});
  const chapterLink = 'a[href^="#"]:not([data-open-growth])';
  addEventListener('pointerdown', e=>{
    if (!e.target.closest(chapterLink)) interruptJump();
  }, true);
  document.addEventListener('click', e=>{
    if (!e.target.closest(chapterLink)) interruptJump();
  }, true);
  addEventListener('keydown', e=>{
    if (['Tab','Escape',' ','Home','End','PageUp','PageDown','ArrowUp','ArrowDown'].includes(e.key)) interruptJump();
  }, true);
  motion.addEventListener('change', event=>{
    const jump = pendingJump;
    interruptJump(event);
    if (jump) land(jump);
  });
  all(chapterLink).forEach(link => {
    link.addEventListener('click', event=>{
      if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
      const dest=$(link.hash);
      if(!dest) return;
      event.preventDefault();
      navigate({link, dest, keyboard:event.detail===0});
    });
  });
  // Dragging is limited to handles on touch devices. Each window remains reachable.
  function parseTranslate(str) {
    if (!str) return [0, 0];
    const parts = str.trim().split(/\s+/);
    return [parseFloat(parts[0]) || 0, parseFloat(parts[1]) || 0];
  }
  function measurePaneMetrics(el, sibling, i) {
    const frameRect = frame.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const other = sibling.getBoundingClientRect();
    const [curTx, curTy] = parseTranslate(el.style.translate);
    const desktop = innerWidth > 760;
    const margin = desktop ? 30 : 10;
    const seam = 0; // touching is allowed; the outer gutter is independent
    const startL = r.left - frameRect.left;
    const startT = r.top - frameRect.top;
    const otherL = other.left - frameRect.left;
    const otherR = other.right - frameRect.left;
    const rawMinX = desktop && i === 1 ? otherR + seam : margin;
    const rawMaxX = desktop && i === 0 ? otherL - seam - r.width : frameRect.width - margin - r.width;
    const minX = Math.min(rawMinX, rawMaxX);
    const maxX = Math.max(rawMinX, rawMaxX);
    const rawMinY = desktop ? Math.max(224, frameRect.height * .31) : (i === 0 ? frameRect.height * .4 : frameRect.height * .6);
    const rawMaxY = frameRect.height - r.height - 12;
    const minY = Math.min(rawMinY, rawMaxY);
    const maxY = Math.max(rawMinY, rawMaxY);
    return {
      w: r.width,
      h: r.height,
      startL,
      startT,
      baseL: startL - curTx,
      baseT: startT - curTy,
      otherL,
      otherR,
      otherTop: other.top - frameRect.top,
      minX,
      maxX,
      minY,
      maxY,
      startGap: i === 0 ? (otherL - (startL + r.width)) : (startL - otherR),
    };
  }
  panes.forEach((el,i)=>{
    let drag=null, downBlocked=false, suppressClickUntil=0;
    const sibling=panes[1-i];
    const perchId=el.dataset.perch;

    function releaseCapture(pointerId) {
      try {
        if (pointerId != null && el.hasPointerCapture(pointerId)) {
          el.releasePointerCapture(pointerId);
        }
      } catch (_) {}
    }

    function applyPanePosition(m, x, y) {
      const nx = clamp(x, m.minX, m.maxX);
      // Ease into alignment in the last few pixels. Keep keyboard nudges exact.
      const gap = i ? nx - m.otherR : m.otherL - nx - m.w;
      const dy = y - m.otherTop;
      const magnet = m.moved && innerWidth > 760
        ? (1-ease(gap, 32, 64)) * (1-ease(Math.abs(dy), 6, 14)) : 0;
      const ny = clamp(y - dy * magnet, m.minY, m.maxY);
      const tx = nx - m.baseL;
      const ty = ny - m.baseT;
      el.style.translate = `${tx.toFixed(2)}px ${ty.toFixed(2)}px`;
      if (stage.syncPane) {
        stage.syncPane(perchId, nx, ny, m.w, m.h);
      } else {
        stage.align();
      }
      return [nx, ny];
    }

    function cancelDrag() {
      if (!drag) return;
      const prev = drag;
      drag = null;
      activeDrags.delete(cancelDrag);
      requestUpdate();
      el.classList.remove('is-dragging');
      releaseCapture(prev.pointerId);
      if (prev.moved) suppressClickUntil = performance.now() + 400;
    }

    el.addEventListener('dragstart', e => e.preventDefault());

    el.addEventListener('pointerdown', e=>{
      if (e.button !== 0 || !e.isPrimary) return;
      stage.worldInput();
      if (e.pointerType === 'touch' && !e.target.closest('.toolbar')) {
        downBlocked = false;
        return;
      }
      const st = stage.state();
      if (world.inert || (!st.automatic && (st.phase || st.pending))) {
        downBlocked = true;
        return;
      }
      downBlocked = false;
      cancelDrag();
      const m = measurePaneMetrics(el, sibling, i);
      drag = {
        ...m,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        curX: m.startL,
        curY: m.startT,
        moved: false,
        threshold: e.pointerType === 'touch' ? 6 : (innerWidth > 760 && m.startGap < 94 ? .75 : 4),
      };
      activeDrags.add(cancelDrag);
      stage.setWorldActive(false);
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
    });

    el.addEventListener('pointermove', e=>{
      if (!drag || e.pointerId !== drag.pointerId) return;
      const st = stage.state();
      if (world.inert || (!st.automatic && (st.phase || st.pending))) {
        cancelDrag();
        return;
      }
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) <= drag.threshold) return;
        drag.moved = true;
        el.classList.add('is-dragging');
      }
      const [nx, ny] = applyPanePosition(drag, drag.startL + dx, drag.startT + dy);
      drag.curX = nx;
      drag.curY = ny;
    });

    el.addEventListener('pointerup', e=>{
      if (!drag || e.pointerId !== drag.pointerId) return;
      const prev = drag;
      drag = null;
      activeDrags.delete(cancelDrag);
      requestUpdate();
      el.classList.remove('is-dragging');
      releaseCapture(prev.pointerId);
      if (prev.moved) {
        suppressClickUntil = performance.now() + 400;
        const curGap = i === 0
          ? (prev.otherL - (prev.curX + prev.w))
          : (prev.curX - prev.otherR);
        const st = stage.state();
        const onWorldPane = st.index === 1 || st.index === 2;
        const broughtCloser = prev.startGap - curGap >= Math.min(15, Math.max(.95, prev.startGap*.2));
        const aligned = curGap <= 32 && Math.abs(prev.startT - prev.otherTop) > 8 &&
          Math.abs(prev.curY - prev.otherTop) < 1;
        if (!world.inert && innerWidth > 760 && onWorldPane && (st.automatic || (!st.phase && !st.pending)) &&
            curGap < 94 && (broughtCloser || aligned)) {
          stage.show(st.index === 1 ? 2 : 1);
        }
      } else {
        suppressClickUntil = 0;
      }
    });

    el.addEventListener('pointercancel', cancelDrag);
    el.addEventListener('lostpointercapture', cancelDrag);

    el.addEventListener('click', e=>{
      if (e.detail > 0) {
        if (downBlocked) {
          downBlocked = false;
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
        if (performance.now() < suppressClickUntil) {
          suppressClickUntil = 0;
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
      }
      const st = stage.state();
      if (!world.inert && (st.automatic || (!st.phase && !st.pending))) {
        stage.worldInput();
        stage.show(i + 1);
      }
    });

    el.addEventListener('keydown', e=>{
      if (e.key === 'Escape' && drag) {
        e.preventDefault();
        cancelDrag();
        return;
      }
      const dir = {ArrowRight:[12,0], ArrowLeft:[-12,0], ArrowDown:[0,12], ArrowUp:[0,-12]}[e.key];
      const st = stage.state();
      if (!dir || world.inert || (!st.automatic && (st.phase || st.pending))) return;
      e.preventDefault();
      stage.worldInput();
      const m = measurePaneMetrics(el, sibling, i);
      const unit = e.shiftKey ? 1/12 : 1;
      applyPanePosition(m, m.startL + dir[0]*unit, m.startT + dir[1]*unit);
    });
  });
  addEventListener('hashchange',()=>{
    directDownload = location.hash==='#download';
    requestUpdate();
  });
  // Keep each translation row in the same order as languages.
  const languages=['zh-Hans','zh-Hant','ja','ko','en'];
  const copy={
    world:['她有自己的小世界。','她有自己的小世界。','ここは、彼女の小さな世界。','작은 세상이 있어요.','A little world of her own.'],
    move:['试着把两扇窗靠近一点。','試著把兩扇窗靠近一點。','ふたつの窓を、近づけてみて。','두 창을 조금 더 가까이 옮겨 보세요.','Try moving the windows closer together.'],
    photo:['窗边的海.jpg','窗邊的海.jpg','窓辺の海.jpg','창밖의 바다.jpg','Seascape.jpg'],
    note:['午后随记','午後隨記','午後のメモ','오후의 기록','Afternoon notes'],
    sentence:['窗里，一小片海。\n窗沿上，茸茸。','窗裡，一小片海。\n窗沿上，茸茸。','窓の中に、小さな海。\n窓辺に、ロンロン。','창 안에는 작은 바다.\n창가에는 룽룽.','A little sea in the frame.\nRongRong on the sill.'],
    meet:['偶尔，看看她。','偶爾，看看她。','ときどき、そっと眺めて。','가끔은 가만히 바라봐요.','Take a moment with her.'],
    touch:['摸摸茸茸','摸摸茸茸','ロンロンをなでる','룽룽 쓰다듬기','Pet RongRong'],
    play:['今天想玩什么？','今天想玩什麼？','今日は何して遊ぶ？','오늘은 뭐 하고 놀까요?','What shall we play?'],
    fly:['扑蝶','撲蝶','蝶を追う','나비 잡기','Butterfly'],
    yarn:['毛线球','毛線球','毛糸玉','털실 뭉치','Yarn'],
    find:['捉迷藏','捉迷藏','かくれんぼ','숨바꼭질','Hide and seek'],
    rest:['你忙你的，她睡她的。','你忙你的，她睡她的。','あなたは仕事、彼女はお昼寝。','당신이 일하는 동안, 잠들어요.','You work. She naps.'],
    half:['你写完了半页，她已经睡了半晌。','你寫完了半頁，她已經睡了半晌。','半ページ書く間に、もうすっかり夢の中。','반 페이지를 쓴 사이 벌써 꿈속이에요.','Half a page later, she’s fast asleep.'],
    wake:['轻轻叫醒她','輕輕叫醒她','そっと起こす','살며시 깨우기','Wake her gently'],
    home:['把我带回家吧。','把我帶回家吧。','おうちに連れてって。','집에 데려가 주세요.','Take me home.'],
    get:['下载 Mac 版','下載 Mac 版','Mac 版をダウンロード','Mac용 다운로드','Download for Mac'],
    storeSoon:['即将上架','即將上架','近日配信','출시 예정','Coming soon'],
    store:['前往 Mac App Store','前往 Mac App Store','Mac App Store で見る','Mac App Store에서 보기','View on the Mac App Store'],
    peek:['逗逗箱子里的茸茸','逗逗箱子裡的茸茸','箱のロンロンと遊ぶ','상자 속 룽룽과 놀기','Play with RongRong in the box'],
    wool:['拨动毛线球，和茸茸捉迷藏','撥動毛線球，和茸茸捉迷藏','毛糸玉でロンロンとかくれんぼ','털실 뭉치로 룽룽과 숨바꼭질하기','Roll the yarn to play hide-and-seek with RongRong'],
    install:['如何安装','如何安裝','インストール','설치 방법','Installation'],
    privacy:['隐私','隱私','プライバシー','개인정보','Privacy'],
    top:['回到开头 ↑','回到開頭 ↑','上に戻る ↑','처음으로 ↑','Back to top ↑'],
    instructions:["退出正在运行的茸茸，打开 DMG，将 RongRong 拖入「应用程序」。", "結束執行中的茸茸，打開 DMG，將 RongRong 拖入「應用程式」。", "ロンロンを終了し、DMG を開いて RongRong を「アプリケーション」にドラッグします。", "실행 중인 룽룽을 종료하고 DMG를 열어 RongRong을 응용 프로그램 폴더로 드래그하세요.", "Quit RongRong if it’s running, open the DMG, and drag RongRong to Applications."],
    notice:["这里的窗口由网页模拟。网页不会读取你 Mac 上的窗口或文件。语言偏好保存在当前浏览器中。", "這裡的視窗由網頁模擬。網頁不會讀取你 Mac 上的視窗或檔案。語言偏好會儲存在目前的瀏覽器中。", "このページのウィンドウはデモです。Mac 上のウィンドウやファイルは読み取りません。言語設定はブラウザに保存されます。", "이 페이지의 창은 데모입니다. Mac의 창이나 파일을 읽지 않아요. 언어 설정은 이 브라우저에 저장됩니다.", "The windows here are simulated. This page doesn’t read windows or files on your Mac. Your language preference is saved in this browser."]
  };
  // A real listing replaces the availability note in the same text node.
  const listing = $('[data-app-store][href] .store-label');
  if (listing) listing.dataset.copy = 'store';
  function translate() {
    const lang=Math.max(0,languages.indexOf(document.documentElement.dataset.lang));
    all('[data-copy]').forEach(el=>el.textContent=copy[el.dataset.copy][lang]);
    all('[data-label]').forEach(el=>el.setAttribute('aria-label',copy[el.dataset.label][lang]));
    near.translate(copy.wake[lang]);
    $('[data-copy="move"]').textContent=copy[innerWidth<=760?'tap':'move'][lang];
  }
  copy.tap=['轻点另一扇窗。','輕點另一扇窗。','もう一つの窓をタップして。','다른 창을 눌러 보세요.','Tap the other window.'];
  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['data-lang']});
  translate();
  addEventListener('resize',translate);
  update();
  addEventListener('pageshow',requestUpdate);
})();
