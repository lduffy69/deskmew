// The link itself owns the download. The paper only follows the gesture.
window.createTicket = function (home, link, motion, hearPaper) {
  'use strict';
  const stub = link.querySelector('.format');
  const seal = home.querySelector('.face .seal');
  const clamp = v => Math.max(0, Math.min(1, v));
  const mix = (a, b, t) => a + (b - a) * t;
  function ease(t, a = 0, b = 1) {
    const f = clamp((t - a) / (b - a));
    return f * f * (3 - 2 * f);
  }
  const layer = document.createElement('div');
  layer.className = 'ticket-flight';
  layer.setAttribute('aria-hidden', 'true');
  const turn = document.createElement('div');
  turn.className = 'ticket-turn';
  const front = document.createElement('div');
  front.className = 'ticket-front';
  front.textContent = stub.textContent;
  turn.append(front, seal.cloneNode(true));
  layer.append(turn);

  let frame, cooldown, grip, sheet, busy = false, dragged = false, landed = false;
  function destination(rect) {
    const stamp = seal.getBoundingClientRect();
    return {
      x: stamp.left - rect.left + stamp.width / 2,
      y: stamp.top - rect.top + stamp.height / 2,
      w: seal.offsetWidth, h: seal.offsetHeight
    };
  }
  function prepare() {
    const src = stub.getBoundingClientRect();
    const rect = home.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(home.querySelector('h2'));
    const title = text.getBoundingClientRect();
    text.selectNodeContents(link.querySelector('[data-copy="get"]'));
    const label = text.getBoundingClientRect();
    const w = src.width, h = src.height;
    const portrait = rect.width <= rect.height;
    const end = destination(rect);
    const teeth = [];
    // Small irregular fibres between the perforations. Both pieces use this cut.
    for (let y = 5, i = 0; y < h - 3; y += 5, i++) {
      teeth.push([.6, y], [-1 - .48 * Math.sin(i * 7), y + 1.4], [.3, y + 2.8]);
    }
    const cut = [[0, 0], ...teeth, [0, h]].map(([x, y]) =>
      'calc(var(--cut) + var(--feed, 0px) + ' + x + 'px) ' + y + 'px');
    link.style.setProperty('--rip', cut.join(','));
    link.dataset.tear = '';
    Object.assign(layer.style, {width: w+'px', height: h+'px', fontSize: getComputedStyle(stub).fontSize});
    layer.classList.toggle('portrait-flight', portrait);
    home.append(layer);
    const mid = src.left + w/2;
    const cross = clamp((mid - label.left + w*.5) / Math.max(1,mid - rect.left - end.x));
    const gap = label.top - title.bottom;
    sheet = {x: src.left - rect.left, y: src.top - rect.top, w, h, teeth, end, portrait,
      tilt: Math.min(21, Math.asin(clamp((src.top-title.bottom+2)/w))*180/Math.PI),
      bend: .285+.55*cross,
      fold: Math.max(.44,Math.min(1,(gap-3)/h)),
      lane: portrait ? Math.min(rect.width - w*.47 - 2, Math.max(title.right+w*.94,mid+w*1.6))
        : (title.bottom + label.top) / 2 - rect.top};
  }

  function position(x, y, angle, flip, sx, sy, lift) {
    const {w,h,portrait} = sheet;
    layer.style.transform = 'translate3d(' + (x-w/2) + 'px,' + (y-h/2) + 'px,0) rotate(' + angle +
      'deg) scale(' + sx + ',' + sy + ')';
    turn.style.transform = 'perspective(400px) rotate' + (portrait?'Y':'X') + '(' + flip + 'deg)';
    layer.style.filter = 'drop-shadow(' + (2*lift) + 'px ' + (1+10*lift) + 'px ' +
      (1+5*lift) + 'px rgba(61,37,18,' + (.23-.10*lift) + '))';
  }

  // Pin the intact edge and move the hinge up one tooth at a time.
  function pull(progress) {
    const {x,y,w,h,teeth,tilt} = sheet;
    const rip = ease(progress, .18, 1);
    const hinge = h * (1 - rip);
    const angle = -3 * ease(progress,0,.22) - (tilt-3)*ease(progress,.12,1) -
      .65 * Math.sin(hinge*2*Math.PI/5) * Math.sin(rip*Math.PI);
    const rad = angle * Math.PI/180, c = Math.cos(rad), s = Math.sin(rad);
    const cx = x + c*w/2 - s*(h/2-hinge);
    const cy = y + hinge + s*w/2 + c*(h/2-hinge);
    const edge = teeth.filter(([,v])=>v>hinge).reverse().map(([u,v])=>u+'px '+v+'px');
    const join = -Math.tan(rad) * hinge;
    front.style.clipPath = 'polygon(' + join + 'px 0,100% 0,100% 100%,3px 100%,0 '+
      (h-3)+'px,'+edge.concat(['0 '+hinge+'px']).join(',')+')';
    front.style.setProperty('--glint', (100 - progress*66) + '%');
    link.style.setProperty('--fiber',rip);
    position(cx,cy,angle,0,1,1,.08+.23*rip);
    return {x:cx,y:cy,angle};
  }

  function fly(start, u) {
    const {w,h,end,lane,portrait,bend,fold} = sheet;
    // Ease the last few frames as the paper makes contact with the cardboard.
    const settle = clamp((u-.84)/.16);
    const t = u + .16*settle*settle*(1-settle);
    const bow = Math.sin(Math.PI*t);
    let x, y;
    if (portrait) {
      // Take the right side of the heading, turning edge-on as we pass it.
      x = mix(start.x,lane,1-Math.pow(1-clamp(t/.21),2)) + (end.x-lane)*ease(t,.36,1);
      const rise = t*ease(t,.05,.33);
      y = mix(start.y,end.y,rise*(2-rise)) - h*1.65*rise*rise*(1-rise);
    } else {
      // The slip curls into the light between the heading and the download link.
      x = mix(start.x,end.x,1-Math.pow(1-t,1.65)*(1+1.8*t));
      y = mix(start.y,lane,1-Math.pow(1-clamp(t/.25),2)) +
          (end.y-lane)*Math.pow(clamp((t-bend)/(1-bend)),2);
    }
    const angle = mix(start.angle,-8,t) + 21*bow*Math.sin(2*Math.PI*t + .12);
    const flip = 180*ease(t,.025,portrait ? .38 : .68) - 12*bow*Math.sin(Math.PI*t*3);
    const tuck = portrait ? .17*Math.sin(ease(t,0,.7)*Math.PI)
      : (1-fold)*ease(t,0,.18)*(1-ease(t,bend+.04,bend+.24));
    const scale = (1 - .18*bow)*(1-tuck);
    position(x,y,angle,flip,scale*mix(1,end.w/w,t),scale*mix(1,end.h/h,t),.31*(1-t)+.67*bow);
    front.style.setProperty('--glint', (34 - t*85) + '%');
    // Feed a fresh end from under the ticket only once the old one has cleared it.
    const feed = ease(t,.52,.93);
    link.style.setProperty('--feed', ((w+3)*feed)+'px');
    link.style.setProperty('--fiber',1-feed);
  }
  function clearSheet() {
    layer.remove();
    sheet = null;
    delete link.dataset.tear;
    delete link.dataset.pull;
    for(const key of ['--rip','--feed','--fiber'])link.style.removeProperty(key);
  }
  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(cooldown);
    grip = null;
    busy = false;
    clearSheet();
    link.removeAttribute('aria-busy');
    home.classList.remove('stamping');
  }
  function stamp() {
    landed = true;
    clearSheet();
    home.classList.add('sealed','stamping');
  }
  function activate(from=0) {
    busy = true;
    if (motion.matches) {
      home.classList.add('sealed');
      cooldown = setTimeout(stop, 500);
      return;
    }
    if (!sheet) prepare();
    landed = false;
    link.setAttribute('aria-busy','true');
    home.classList.remove('sealed','stamping');
    delete link.dataset.pull;
    hearPaper();
    const tearMs = mix(370,125,from);
    const flightMs = sheet.portrait ? 750 : 884;
    const start = performance.now();
    let launch;
    let movingBox = home.dataset.beat !== 'peek';
    function render(now) {
      const elapsed = Math.max(0, now-start);
      if(elapsed < tearMs) pull(mix(from,1,elapsed/tearMs));
      else if(elapsed < tearMs+flightMs) {
        if(!launch)launch=pull(1);
        const progress = (elapsed-tearMs)/flightMs;
        // On an early tap the camera may still be moving into the final shot.
        if (movingBox && progress > .45) {
          sheet.end = destination(home.getBoundingClientRect());
          movingBox = false;
        }
        fly(launch,progress);
      } else if (!landed) stamp();
      if(elapsed < 2190) frame = requestAnimationFrame(render);
      else stop();
    }
    render(start);
  }

  // A short tug springs back. A full tug also works when a touchscreen
  // suppresses the click after a swipe. Stay in the original user gesture.
  const modified = e => e.altKey || e.ctrlKey || e.metaKey || e.shiftKey;
  let pulled = 0;
  link.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    dragged = false;
    if (busy || motion.matches || modified(e) || !stub.contains(e.target)) return;
    link.setPointerCapture(e.pointerId);
    grip = {id: e.pointerId, x: e.clientX, y: e.clientY, progress: 0};
  });
  link.addEventListener('pointermove', e => {
    if (!grip || e.pointerId !== grip.id) return;
    const dx = e.clientX - grip.x;
    if (!dragged && dx < 5) return;
    if (!dragged) {
      dragged = true;
      prepare();
      link.dataset.pull = '';
    }
    grip.progress = Math.min(.92, clamp((dx - 4) / (sheet.w * .60)));
    pull(grip.progress);
  });
  function release(e) {
    if (!grip || e.pointerId !== grip.id) return;
    const from = grip.progress;
    // Capture also delivers releases outside the link. Ignore swipes away.
    const moved = Math.hypot(e.clientX - grip.x, e.clientY - grip.y);
    grip = null;
    if (!dragged) {
      dragged = moved >= 8;
      return;
    }
    if (e.type === 'pointerup' && from >= .35 && !modified(e)) {
      pulled = from;
      link.click();
      pulled = 0;
      return;
    }
    busy = true;
    const start = performance.now();
    function relax(now) {
      const u = clamp((now - start) / 175);
      if (u === 1) return stop();
      pull(from * (1 - ease(u)));
      frame = requestAnimationFrame(relax);
    }
    frame = requestAnimationFrame(relax);
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) link.addEventListener(type, release);
  link.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0) return;
    // Ignore a trailing pointer click after a drag, including a cancelled one.
    if ((e.detail && dragged) || grip || (busy && !modified(e))) {
      e.preventDefault();
      return;
    }
    if (!modified(e)) activate(pulled);
  });
  link.addEventListener('keydown', e => {
    if (e.key !== ' ' || modified(e)) return;
    e.preventDefault();
    if (!e.repeat) link.click();
  });
  function reset() {
    stop();
    home.classList.remove('sealed');
  }
  window.addEventListener('resize', stop);
  window.addEventListener('blur', () => { if (grip) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  motion.addEventListener('change', stop);
  return {reset};
};
