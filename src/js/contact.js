/* The paper alarm clock shows the time in Graz and rings when it is pressed. */
(() => {
  'use strict';
  const clock = document.querySelector('[data-clock]');
  const caption = document.querySelector('[data-clock-text]');
  const copy = document.querySelector('[data-copy]');

  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(copy.dataset.copy);
        copy.textContent = 'Copied';
      } catch {
        copy.textContent = 'Could not copy';
      }
      setTimeout(() => { copy.textContent = 'Copy'; }, 2400);
    });
  }
  if (!clock) return;

  const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Vienna', hour: 'numeric', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const hands = Object.fromEntries([...clock.querySelectorAll('[data-hand]')].map(hand => [hand.dataset.hand, hand]));
  let shown = '';

  function habit(hour) {
    if (hour < 7) return 'I’m probably asleep. Press the clock to wake me up.';
    if (hour < 22) return 'A good time to write. Press the clock and it rings.';
    return 'I’ll probably answer tomorrow, but the clock still rings.';
  }

  function tick() {
    const part = Object.fromEntries(format.formatToParts(new Date()).map(({ type, value }) => [type, Number(value)]));
    const turn = (hand, degrees) => hand?.setAttribute('transform', `rotate(${degrees})`);
    turn(hands.hour, (part.hour % 12) * 30 + part.minute / 2);
    turn(hands.minute, part.minute * 6);
    if (still.matches) hands.second?.setAttribute('visibility', 'hidden');
    else turn(hands.second, part.second * 6);
    const text = `It’s ${part.hour}:${String(part.minute).padStart(2, '0')} in Graz. ${habit(part.hour)}`;
    if (text !== shown) { caption.textContent = text; shown = text; }
    if (!document.hidden) setTimeout(tick, 1000 - Date.now() % 1000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  tick();

  /* Two small bells struck by a hammer: short metallic partials, 14 strokes. */
  let audio = null;
  function ring() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    audio ||= new Context();
    audio.resume();
    const out = audio.createGain();
    out.gain.value = .16;
    out.connect(audio.destination);
    for (let stroke = 0; stroke < 28; stroke += 1) {
      const at = audio.currentTime + .02 + stroke * .06;
      const base = stroke % 2 ? 2093 : 2349;
      for (const [ratio, level, fade] of [[1, .5, .16], [2.76, .3, .1], [5.4, .2, .05]]) {
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        tone.frequency.value = base * ratio;
        gain.gain.setValueAtTime(level, at);
        gain.gain.exponentialRampToValueAtTime(.0008, at + fade);
        tone.connect(gain).connect(out);
        tone.start(at);
        tone.stop(at + fade);
      }
    }
  }

  clock.addEventListener('click', () => {
    if (clock.classList.contains('is-ringing')) return;
    clock.classList.add('is-ringing');
    ring();
    setTimeout(() => clock.classList.remove('is-ringing'), 1700);
  });
})();
