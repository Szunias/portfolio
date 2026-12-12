/* One silent film runs underneath both walkthroughs. The original, self-contained
   movies remain available through the links when JavaScript is unavailable. */
(function () {
  'use strict';
  const player = document.querySelector('.steel-player');
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!player || !Context || !window.fetch || location.protocol === 'file:') return;
  const find = selector => player.querySelector(selector);
  const stage = find('[data-ft-stage]');
  const hero = find('.ft-hero');
  const showSession = find('.show-session input');
  const tracks = find('.mix-controls');
  const transport = find('.mix-transport');
  const play = find('.mix-play');
  const mute = find('.mix-mute');
  const level = find('.mix-level');
  const expand = find('.mix-expand');
  const seek = find('.mix-seek');
  const range = seek.querySelector('input');
  const clock = find('.mix-clock');
  const info = find('.mix-info');
  const files = find('.mix-files');
  const video = document.createElement('video');
  video.className = 'ft-hero__film';
  video.playsInline = true;
  video.muted = true;
  video.poster = stage.querySelector('img').src;
  const buffers = new Map();
  const loading = new Map();
  let context, output, source, startedAt, frame, decoded;
  let track, walkthrough = 'fx', playing = false, muted = false, pending = 0;

  const screen = find('.screen-play');
  const strip = find('.reaper-strip');
  const shot = find('.reaper-image');
  const highlight = find('.reaper-highlight');
  const cursor = find('.reaper-cursor');
  const notes = find('.reaper-notes');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const menus = Array.from(notes.querySelectorAll('[data-cues]'));
  const sequences = new Map(menus.map(label => {
    const menu = label.querySelector('select');
    const cues = Array.from(menu.options, option => ({
      ...option.dataset, title: option.textContent.split(' · ')[1], time: Number(option.value) / 24
    }));
    menu.addEventListener('change', () => jump(Number(menu.value) / 24));
    return [label.dataset.cues, { menu, cues }];
  }));
  let cues, menu;
  let current = -1, scale, left, still;
  const images = new Map();

  function loadImage(cue) {
    if (!cue || images.has(cue.src)) return;
    const image = new Image();
    images.set(cue.src, image);
    image.src = cue.src;
  }

  // The arrange screenshots are 2816 x 792. Their first 710 pixels contain
  // track controls. Each crop is calibrated to its own REAPER zoom and origin.
  function showCue(time, resized = false) {
    if (!track || notes.hidden) return;
    const index = cues.findLastIndex(cue => cue.time <= time + 0.0001);
    const cue = cues[index];
    if (resized || index !== current) {
      current = index;
      const trackNumber = document.createElement('span');
      trackNumber.textContent = 'Track ' + cue.trackId;
      find('.reaper-track').replaceChildren(walkthrough === 'music' ? 'Music' : 'Sound effects', ' ', trackNumber);
      menu.parentElement.querySelector('.reaper-title').textContent = cue.title;
      find('.reaper-detail').textContent = cue.detail;
      menu.selectedIndex = index;
      strip.setAttribute('aria-label', 'Replay ' + cue.title);
      loadImage(cue);
      loadImage(cues[index + 1]);
      const width = strip.clientWidth;
      const height = strip.clientHeight;
      const y = Number(cue.y), h = Number(cue.height);
      scale = Math.max(width / 2816, Math.min(0.35, height / (h * 2.6)));
      const center = y + h * (cue.trackId === '43' ? 1.15 : 0.5);
      const top = Math.min(0, Math.max(height - 792 * scale, height / 2 - center * scale));
      const midpoint = (cue.time + (cues[index + 1]?.time || Number(range.max))) / 2;
      still = (710 + (midpoint - cue.origin) * cue.speed) * scale - width / 2;
      shot.style.backgroundImage = 'url("' + cue.src + '")';
      shot.style.width = 2816 * scale + 'px';
      shot.style.height = 792 * scale + 'px';
      shot.style.top = top + 'px';
      highlight.style.top = top + y * scale + 'px';
      highlight.style.height = h * scale + 'px';
    }
    const x = (710 + (time - cue.origin) * cue.speed) * scale;
    const width = strip.clientWidth;
    const follow = reduce.matches ? still : x - width / 2;
    left = Math.max(0, Math.min(2816 * scale - width, follow));
    if (reduce.matches) left = Math.max(x - width + 1, Math.min(left, x));
    shot.style.transform = 'translateX(' + -left + 'px)';
    cursor.style.transform = 'translateX(' + (x - left) + 'px)';
  }
  if (window.ResizeObserver) new ResizeObserver(() => showCue(video.currentTime, true)).observe(strip);
  else window.addEventListener('resize', () => showCue(video.currentTime, true));

  // The full mix keeps the last walkthrough. Hiding the timeline changes
  // only the layout, so the film and audio never have to restart.
  function setView() {
    notes.hidden = strip.hidden = !showSession.checked;
    hero.classList.toggle('has-session', showSession.checked);
    hero.dataset.view = walkthrough;
    for (const label of menus) label.hidden = label.dataset.cues !== walkthrough;
    ({ menu, cues } = sequences.get(walkthrough));
    showCue(video.currentTime, true);
  }
  showSession.addEventListener('change', setView);

  function jump(time) {
    start(track, Math.max(0, Math.min(time, Number(range.max) - 0.05)));
  }
  strip.addEventListener('click', event => {
    const cue = cues[current];
    const x = (event.clientX - strip.getBoundingClientRect().left + left) / scale;
    jump(event.detail && x >= 710 ? Number(cue.origin) + (x - 710) / cue.speed : cue.time);
  });

  function sound(button) {
    if (buffers.has(button)) return Promise.resolve(buffers.get(button));
    if (!loading.has(button)) {
      loading.set(button, fetch(button.dataset.src).then(response => {
        if (!response.ok) throw new Error('Audio unavailable');
        return response.arrayBuffer();
      }).then(data => context.decodeAudioData(data)).then(buffer => {
        buffers.set(button, buffer);
        return buffer;
      }).finally(() => loading.delete(button)));
    }
    return loading.get(button);
  }

  function stop() {
    cancelAnimationFrame(frame);
    if (!source) return;
    source.stop();
    source.disconnect();
    source = null;
  }

  function pause() {
    ++pending;
    playing = false;
    video.pause();
    stop();
    screen.setAttribute('aria-label', 'Play film');
    play.setAttribute('aria-label', 'Play');
    player.classList.remove('is-playing');
    info.textContent = '';
  }

  function display() {
    const time = video.currentTime;
    showCue(time);
    range.value = time;
    seek.style.setProperty('--progress', (range.valueAsNumber / range.max * 100) + '%');
    const label = '0:' + String(Math.floor(time)).padStart(2, '0');
    if (clock.textContent !== label) {
      clock.textContent = label;
      range.setAttribute('aria-valuetext', label);
    }
  }

  // The picture is the clock. Restart the one audible buffer after a seek,
  // stall or an actual discontinuity in playback.
  function sync() {
    cancelAnimationFrame(frame);
    display();
    if (!playing || !decoded || video.paused || video.seeking || video.readyState < 3) return stop();
    const time = video.currentTime;
    if (source && Math.abs(context.currentTime - startedAt - time) > 0.075) stop();
    if (!source && time < decoded.duration) {
      source = context.createBufferSource();
      source.buffer = decoded;
      source.connect(output);
      startedAt = context.currentTime - time;
      source.start(0, time);
    }
    frame = requestAnimationFrame(sync);
  }

  function select(group, button) {
    for (const item of group.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item === button));
  }

  function volume() {
    const value = muted ? 0 : Number(level.value);
    if (output) output.gain.value = value;
    mute.setAttribute('aria-label', value ? 'Mute' : 'Unmute');
    player.classList.toggle('is-muted', !value);
  }

  function unavailable() {
    pause();
    info.textContent = 'Playback failed. Try again or open the original film.';
    files.hidden = false;
  }

  async function start(nextTrack, time, resume = true) {
    const request = ++pending;
    stop();
    playing = resume;
    decoded = null;
    const first = !track;
    if (first) {
      screen.hidden = false;
      stage.replaceChildren(video, screen);
      video.setAttribute('aria-label', stage.dataset.ftLabel);
      hero.classList.add('is-film');
      transport.hidden = find('.mix-panel').hidden = false;
    }
    if (first || video.error) video.src = stage.dataset.src;
    if (time !== undefined) video.currentTime = time;
    screen.setAttribute('aria-label', resume ? 'Pause film' : 'Play film');
    track = nextTrack;
    select(tracks, track);
    if (track.dataset.track !== 'mix') walkthrough = track.dataset.track;
    setView();
    play.setAttribute('aria-label', resume ? 'Pause' : 'Play');
    player.classList.toggle('is-playing', resume);
    info.textContent = '';
    if (!resume) return;
    try {
      if (!context) {
        context = new Context();
        output = context.createGain();
        output.connect(context.destination);
        volume();
      }
      if (!buffers.has(track) || context.state !== 'running') {
        video.pause();
        info.textContent = 'Loading ' + track.textContent.trim().toLowerCase() + '…';
      }
      const [, buffer] = await Promise.all([context.resume(), sound(track)]);
      // Rapid switching must never let a late response start an old selection.
      if (request !== pending) return;
      decoded = buffer;
      await video.play();
      if (request !== pending) return;
      info.textContent = '';
      sync();
      if (!navigator.connection?.saveData) {
        for (const other of tracks.children) sound(other).catch(() => {});
      }
    } catch (error) {
      if (request === pending) unavailable();
    }
  }

  function reveal() {
    player.scrollIntoView({block: 'start'});
    play.focus({preventScroll: true});
  }
  function toggle() {
    if (playing) pause();
    else start(track, video.ended ? 0 : undefined);
  }

  for (const button of tracks.children) button.addEventListener('click', () => {
    if (button === track && !video.ended) return;
    start(button, video.ended ? 0 : undefined, playing || video.ended);
  });
  document.querySelectorAll('.frankenstahl a[data-ft-play]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const mode = link.dataset.listen || 'mix';
      if (mode !== 'mix') showSession.checked = true;
      start(find('[data-track="' + mode + '"]'), Number(link.dataset.t));
      reveal();
    });
  });
  play.addEventListener('click', toggle);
  screen.addEventListener('click', toggle);
  video.addEventListener('ended', pause);
  player.addEventListener('keydown', event => {
    if (!track || event.target.matches('select, .mix-level') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      video.currentTime = Math.max(0, Math.min(Number(range.max), video.currentTime + (event.key === 'ArrowLeft' ? -1 : 1) * (event.shiftKey ? 5 : 1)));
    }
  });
  video.addEventListener('error', unavailable);
  video.addEventListener('pause', () => {
    // Loading a soundtrack deliberately holds the picture with decoded=null.
    // A native interruption after playback starts must also reset the controls.
    if (video.paused && playing && decoded && !video.error) pause();
  });
  for (const name of ['waiting', 'seeking', 'emptied']) video.addEventListener(name, stop);
  for (const name of ['playing', 'seeked', 'timeupdate', 'loadedmetadata']) video.addEventListener(name, sync);
  range.addEventListener('input', () => {
    stop();
    video.currentTime = range.valueAsNumber;
    display();
  });
  level.addEventListener('input', () => { muted = false; volume(); });
  mute.addEventListener('click', () => {
    muted = !muted && Number(level.value) > 0;
    if (!Number(level.value)) level.value = 1;
    volume();
  });
  if (document.fullscreenEnabled && player.requestFullscreen) {
    expand.hidden = false;
    expand.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else player.requestFullscreen();
    });
    document.addEventListener('fullscreenchange', () => {
      expand.setAttribute('aria-label', document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen');
    });
  }
  window.addEventListener('pagehide', pause);
  files.hidden = true;
  player.classList.add('is-ready');
})();
