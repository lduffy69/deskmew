// H3 · 4 PM. No audio request or AudioContext until the listener opts in.
(() => {
  const button = document.getElementById('musicToggle');
  const film = document.getElementById('filmVideo');
  const track = new URL('assets/afternoon-h3.mp3', document.baseURI);
  const volume = 0.22;
  const resumeRamp = 0.08; // Only smooth a restart in the middle of a note.
  const loopLength = 72;
  const labels = {
    en: ['Music · 4 PM', 'Play music', 'Turn off music', 'Loading music…', 'Music paused for the film', 'Music unavailable · Retry'],
    'zh-CN': ['背景音乐 · 午后四点', '开启音乐', '关闭音乐', '正在载入音乐', '短片播放中，音乐已暂歇', '音乐加载失败，点击重试'],
    'zh-TW': ['背景音樂 · 午後四點', '開啟音樂', '關閉音樂', '正在載入音樂', '短片播放中，音樂已暫停', '音樂載入失敗，點按重試'],
    ja: ['BGM · 午後四時', '音楽を流す', '音楽を止める', '読み込み中…', '動画の再生中は音楽を一時停止します', '音楽を再読み込み'],
    ko: ['배경 음악 · 오후 네 시', '음악 켜기', '음악 끄기', '음악 불러오는 중…', '동영상 재생 중 음악 일시 정지', '음악 다시 불러오기']
  };

  let enabled = false, state = 'off', revision = 0;
  let context, gain, decoded, source, started, offset = 0, stopTimer;
  let local, localFrame;
  const useLocalPlayer = track.protocol === 'file:';
  const curve = x => x * x * (3 - 2 * x);
  const filmAudible = () => film && !film.paused && !film.ended && !film.error && !film.muted && film.volume > 0;

  function display(next) {
    state = next;
    const [name, play, stop, loading, paused, retry] = labels[document.documentElement.lang] || labels.en;
    const tip = { off: play, playing: stop, loading, paused, error: retry }[state];
    button.dataset.state = state;
    button.dataset.tip = tip;
    button.setAttribute('aria-label', state === 'error' ? retry : name);
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-busy', String(state === 'loading'));
  }

  // Schedule on the audio clock. An interruption starts at the current level,
  // even if the previous fade has only just begun.
  function fade(to, seconds) {
    if (local) {
      cancelAnimationFrame(localFrame);
      const from = local.volume, start = performance.now();
      function step(now) {
        const x = Math.max(0, Math.min(1, (now - start) / (seconds * 1000)));
        local.volume = from + (to - from) * curve(x);
        if (x < 1) localFrame = requestAnimationFrame(step);
      }
      localFrame = requestAnimationFrame(step);
    } else {
      const now = context.currentTime, level = gain.gain, from = level.value;
      level.cancelScheduledValues(now);
      level.setValueAtTime(from, now);
      for (let i = 1; i <= 64; i++) {
        const x = i / 64;
        level.linearRampToValueAtTime(from + (to - from) * curve(x), now + seconds * x);
      }
    }
  }

  function idleClock() {
    if (!enabled && !source && context?.state === 'running') context.suspend().catch(() => {});
  }

  function silence() {
    if (local) {
      cancelAnimationFrame(localFrame);
      local.volume = 0;
      local.pause();
    }
    if (source) {
      offset = (context.currentTime - started) % source.loopEnd;
      // Let the audio thread finish the stop before suspending its clock.
      source.addEventListener('ended', idleClock, { once: true });
      source.stop();
      source.disconnect();
      source = null;
      gain.gain.cancelScheduledValues(context.currentTime);
      gain.gain.value = 0;
    } else idleClock();
  }

  function resumeClock() {
    if (!context) {
      context = new (window.AudioContext || window.webkitAudioContext)();
      gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(context.destination);
    }
    return context.resume();
  }

  async function start(token) {
    // A directly opened local HTML file cannot reliably fetch neighbouring
    // files. Use a local media element only if its volume is controllable.
    if (useLocalPlayer) {
      if (!local) {
        local = new Audio();
        local.volume = 0;
        if (local.volume !== 0) { local = null; throw new Error('Volume unavailable'); }
        local.loop = true;
        local.src = track.href;
      }
      if (local.error) local.load();
      // The recording already has a soft attack. Set the level before play().
      if (local.paused && local.currentTime === 0) local.volume = volume;
      else fade(volume, resumeRamp);
      await local.play();
      return;
    }
    const ready = resumeClock();
    if (!decoded) {
      decoded = fetch(track).then(response => {
        if (!response.ok) throw new Error('Music unavailable');
        return response.arrayBuffer();
      }).then(data => context.decodeAudioData(data)).catch(error => {
        decoded = null;
        throw error;
      });
    }
    const [, buffer] = await Promise.all([ready, decoded]);
    if (token !== revision) return;
    if (!source && offset === 0) gain.gain.setValueAtTime(volume, context.currentTime);
    else fade(volume, resumeRamp);
    if (source) return;
    source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopEnd = Math.min(loopLength, buffer.duration);
    source.connect(gain);
    started = context.currentTime - offset;
    source.start(0, offset);
  }

  async function update() {
    const blocked = document.hidden || filmAudible();
    const next = !enabled ? 'off' : blocked ? 'paused' : 'playing';
    if (next === state || (next === 'playing' && state === 'loading')) return;
    const token = ++revision;
    clearTimeout(stopTimer);
    if (next !== 'playing') {
      display(next);
      if (document.hidden || !(source || local)) silence();
      else {
        const seconds = filmAudible() ? 0.16 : 0.75;
        fade(0, seconds);
        stopTimer = setTimeout(silence, seconds * 1000 + 30);
      }
      return;
    }
    display('loading');
    try {
      await start(token);
      if (token !== revision) return;
      display('playing');
    } catch (_) {
      if (token !== revision) return;
      enabled = false;
      silence();
      display('error');
    }
  }

  button.addEventListener('click', () => {
    enabled = !enabled;
    // If the first tap is during the film, unlock audio in this gesture.
    // Wait for the film to finish before requesting or starting the track.
    if (enabled && filmAudible() && !useLocalPlayer) {
      try { resumeClock().catch(() => {}); } catch (_) {
        enabled = false;
        display('error');
        return;
      }
    }
    update();
  });
  if (film) {
    for (const event of ['play', 'pause', 'ended', 'volumechange', 'error', 'emptied']) {
      film.addEventListener(event, update);
    }
  }
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pagehide', () => {
    ++revision;
    clearTimeout(stopTimer);
    silence();
    display(enabled ? 'paused' : 'off');
  });
  window.addEventListener('pageshow', update);
  new MutationObserver(() => display(state)).observe(document.documentElement, {
    attributes: true, attributeFilter: ['lang']
  });
  display('off');
  button.hidden = false;
})();
