/* One player for the whole page. Anything with data-tape plays its file in the
   small bar at the bottom; a link still opens the file without JavaScript.
   The music catalogue keeps its addresses encoded in data-src-e. */
(() => {
  'use strict';
  const tapes = [...document.querySelectorAll('[data-tape]')];
  if (!tapes.length) return;
  const audio = new Audio();
  audio.preload = 'none';
  let deck = null;
  let current = null;
  let dragging = false;

  const clock = seconds => {
    const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  };

  function build() {
    deck = document.createElement('section');
    deck.className = 'deck';
    deck.setAttribute('aria-label', 'Player');
    deck.innerHTML = '<button class="deck__toggle" type="button"></button><span class="deck__what"><span class="deck__title"></span> <a class="deck__film" hidden>See the film</a></span>'
      + '<span class="deck__seek"><input type="range" min="0" max="1000" value="0" aria-label="Position in the track"></span>'
      + '<span class="deck__time"></span><button class="deck__close" type="button">Close</button>';
    // Next in line for the Tab key, wherever the bar is drawn.
    (current.closest('.shelf') || current.closest('.tapes') || document.querySelector('main')).after(deck);
    document.body.classList.add('has-deck');
    deck.querySelector('.deck__toggle').addEventListener('click', toggle);
    deck.querySelector('.deck__close').addEventListener('click', close);
    const seek = deck.querySelector('input');
    seek.addEventListener('input', () => { dragging = true; time(seek.value / 1000 * audio.duration); });
    // Five seconds a step, on the keyboard too.
    seek.addEventListener('keydown', event => {
      const step = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[event.key];
      if (!step || !Number.isFinite(audio.duration)) return;
      event.preventDefault();
      audio.currentTime = Math.min(audio.duration - .1, Math.max(0, audio.currentTime + step));
    });
    seek.addEventListener('change', () => {
      dragging = false;
      if (Number.isFinite(audio.duration)) audio.currentTime = seek.value / 1000 * audio.duration;
    });
  }

  function time(now = audio.currentTime) {
    if (!deck) return;
    const text = `${clock(now)} of ${clock(Math.round(audio.duration))}`;
    deck.querySelector('.deck__time').textContent = Number.isFinite(audio.duration) ? text : '';
    const seek = deck.querySelector('input');
    seek.setAttribute('aria-valuetext', text);
    if (!dragging && audio.duration) seek.value = String(Math.round(audio.currentTime / audio.duration * 1000));
  }

  function state() {
    const playing = !audio.paused && !audio.ended;
    for (const tape of tapes) {
      const on = tape === current;
      tape.classList.toggle('is-playing', on && playing);
      tape.classList.toggle('is-on', on);
      if (on) tape.setAttribute('aria-current', 'true'); else tape.removeAttribute('aria-current');
      if (tape.tagName === 'BUTTON') tape.setAttribute('aria-pressed', String(on && playing));
    }
    document.documentElement.classList.toggle('is-sounding', playing);
    if (!deck) return;
    deck.classList.toggle('is-playing', playing);
    deck.querySelector('.deck__toggle').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }

  function toggle() {
    if (audio.error) { const again = current; current = null; play(again); return; }
    if (audio.paused) audio.play().catch(state); else audio.pause();
  }

  function close() {
    audio.pause();
    const last = current;
    current = null;
    deck.remove();
    deck = null;
    document.body.classList.remove('has-deck');
    state();
    last?.focus();
  }

  function play(tape) {
    if (tape === current) { toggle(); return; }
    current = tape;
    if (!deck) build();
    deck.querySelector('.deck__title').textContent = tape.dataset.tape;
    const film = deck.querySelector('.deck__film');
    film.hidden = !tape.dataset.page;
    if (tape.dataset.page) film.href = tape.dataset.page;
    audio.src = tape.dataset.srcE ? atob(tape.dataset.srcE) : tape.href;
    if ('mediaSession' in navigator && 'MediaMetadata' in window) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: tape.dataset.tape, artist: tape.dataset.artist || 'Igor Szuniewicz' });
    }
    audio.play().catch(state);
    state();
  }

  for (const tape of tapes) {
    tape.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      play(tape);
    });
  }
  for (const name of ['play', 'pause', 'playing', 'emptied']) audio.addEventListener(name, state);
  audio.addEventListener('timeupdate', () => { if (!dragging) time(); });
  audio.addEventListener('loadedmetadata', () => time());
  audio.addEventListener('ended', () => {
    state();
    const list = current?.closest('[data-tapes="continue"]');
    const next = list && tapes.filter(tape => list.contains(tape));
    const follow = next && next[next.indexOf(current) + 1];
    if (follow) play(follow);
  });
  audio.addEventListener('error', () => {
    if (!deck || !audio.getAttribute('src')) return;
    audio.pause(); // after an error the element still says it is playing
    deck.querySelector('.deck__title').textContent = 'This track did not load. Please try again.';
    state();
  });
  document.addEventListener('site:quiet', () => audio.pause());
})();
