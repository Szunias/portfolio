const { test } = require('node:test');
const assert = require('node:assert/strict');
const { browser, Element, deferred } = require('./helpers/browser-fixture.cjs');

function media(tag, attrs = {}) {
  const el = new Element(tag, attrs);
  el.paused = true;
  el.currentTime = 0;
  el.duration = 10;
  el.pause = () => { el.paused = true; };
  el.play = () => { el.paused = false; return Promise.resolve(); };
  return el;
}

test('poster loop starts only at half visibility and pauses below that threshold', () => {
  const video = media('video', { 'data-src': 'preview.mp4' });
  video.isConnected = true;
  const f = browser({ 'video[data-poster-loop]': [video] });
  let publish;
  f.window.IntersectionObserver = f.context.IntersectionObserver = class {
    constructor(cb, opts) { publish = cb; assert.equal(opts.threshold, 0.5); }
    observe(v) { assert.equal(v, video); }
  };
  f.run('poster-loop.js');
  const at = ratio => publish([{ target: video, isIntersecting: ratio > 0, intersectionRatio: ratio }]);
  at(.01); at(.49);
  assert.equal(video.src, undefined);
  assert.equal(video.paused, true);
  at(.5);
  assert.equal(video.src, 'preview.mp4');
  assert.equal(video.paused, false);
  at(.49);
  assert.equal(video.paused, true);
  at(.51);
  assert.equal(video.paused, false);
});

test('Richter exposes native controls and feedback after a play failure, not an intentional abort', async () => {
  for (const [name, failed] of [['NotSupportedError', true], ['AbortError', false]]) {
    const audio = media('audio'), btn = new Element('button'), fallback = new Element();
    fallback.hidden = true;
    audio.play = () => Promise.reject(Object.assign(new Error(), { name }));
    const f = browser({ '[data-ri-audio]': [audio], '[data-ri-play]': [btn], '[data-ri-fallback]': [fallback] });
    f.document.activeElement = btn;
    f.run('richter.js');
    await btn.emit('click');
    assert.equal(btn.hidden, failed);
    assert.equal(audio.hidden, !failed);
    assert.equal(fallback.hidden, !failed);
    if (failed) {
      assert.equal(audio.controls, true);
      assert.equal(audio.focused, true);
      await audio.emit('playing');
      assert.equal(fallback.hidden, true);
    }
  }
});

function research() {
  const matrix = new Element('table'), status = new Element(), demo = media('video'), hero = media('video');
  const preview = media('video', { 'data-poster-loop': '' });
  const samples = ['first', 'second'].map(name => {
    const audio = media('audio', { src: name + '.wav', 'aria-label': name });
    const td = new Element('td');
    td.append(audio); matrix.append(td);
    audio.parentNode = td;
    td.insertBefore = button => { td.append(button); };
    return audio;
  });
  const f = browser({
    '.ar [data-ar-matrix]': [matrix],
    '[data-ar-status]': [status],
    'video:not([data-poster-loop])': [demo, hero],
  });
  f.run('ai-audio-research.js');
  return { f, status, samples, demo, hero, preview, button: i => samples[i].parentNode.querySelector('button') };
}

test('AI sample stops a native demo and vice versa, including a dynamically created hero; muted loops do not intervene', async () => {
  const { f, samples, demo, hero, preview, button } = research();
  demo.paused = false;
  await button(0).emit('click');
  assert.equal(demo.paused, true);
  assert.equal(samples[0].paused, false);
  preview.paused = false;
  await f.document.emit('play', { target: preview });
  assert.equal(samples[0].paused, false);
  demo.paused = false;
  await f.document.emit('play', { target: demo });
  assert.equal(samples[0].paused, true);
  await button(1).emit('click');
  assert.equal(demo.paused, true);
  hero.paused = false;
  await f.document.emit('play', { target: hero });
  assert.equal(samples[1].paused, true);
});

test('AI sample failure offers its file, ignoring a rejection from a superseded request', async () => {
  const { samples, button, status } = research();
  const old = deferred();
  samples[0].play = () => old.promise;
  await button(0).emit('click');
  samples[1].play = () => Promise.reject(new Error('decode'));
  await button(1).emit('click');
  old.reject(new Error('old'));
  await Promise.resolve();
  assert.match(status.textContent, /second could not play/);
  assert.equal(status.querySelector('a').href, 'second.wav');
});
