/* The opening scrolls away with the page. Its picture dims as it leaves. */
(function () {
  'use strict';
  var scene = document.querySelector('[data-home-scene]');
  var opening = scene && scene.querySelector('.home-scene__opening');
  var hero = opening && opening.querySelector('.hero');
  if (!hero) return;
  var picture = hero.querySelector('.hero__preview');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var header = document.querySelector('.site-header');
  var frame = 0;
  var origin = 0;
  var distance = 1;
  var gone = false;

  function render() {
    frame = 0;
    var progress = Math.max(0, Math.min(1, (window.scrollY - origin) / distance));
    // Only opacity changes; the dark page behind the picture does the dimming.
    if (picture) picture.style.opacity = reduced.matches || !progress ? '' : (1 - 0.7 * progress).toFixed(3);
    // The player only needs to know when the opening has left the screen.
    var nextGone = progress >= 0.98;
    if (nextGone === gone) return;
    gone = nextGone;
    hero.dispatchEvent(new CustomEvent('hero:transition', { detail:{ progress:progress, previewCovered:gone } }));
  }

  function requestRender() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function measure() {
    if (frame) cancelAnimationFrame(frame);
    distance = Math.max(1, opening.offsetHeight);
    origin = Math.max(0, scene.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0));
    render();
  }

  window.addEventListener('scroll', requestRender, { passive:true });
  window.addEventListener('resize', measure, { passive:true });
  window.addEventListener('pageshow', measure);
  // Opening or closing a film brings the whole stage back into view.
  hero.addEventListener('hero:reveal', function () {
    window.scrollTo({ top:origin, behavior:'instant' });
    if (frame) cancelAnimationFrame(frame);
    render();
  });
  hero.addEventListener('hero:playback', function () { requestAnimationFrame(measure); });
  reduced.addEventListener('change', measure);
  if ('ResizeObserver' in window) {
    var observer = new ResizeObserver(measure);
    observer.observe(opening);
    if (header) observer.observe(header);
  }
  measure();
})();
