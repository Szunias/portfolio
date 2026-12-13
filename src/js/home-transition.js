/* Scroll-driven compositing: move the opening as projects cover it. */
(function () {
  'use strict';
  var scene = document.querySelector('[data-home-scene]');
  var opening = scene && scene.querySelector('.home-scene__opening');
  var hero = opening && opening.querySelector('.hero');
  if (!hero) return;
  var cinema = hero.querySelector('.hero__cinema');
  var controls = hero.querySelector('.hero__base');
  // Each control is disabled on its own, when the work panel reaches it.
  var controlItems = controls ? [].slice.call(controls.querySelectorAll('button')).concat([].slice.call(controls.querySelectorAll('a'))) : [];
  var previewToggle = hero.querySelector('[data-preview-toggle]');
  var coverLimits = [];

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var header = document.querySelector('.site-header');
  var frame = 0;
  var start = 0;
  var origin = 0;
  var distance = 1;
  var lastProgress = -1;
  var lastPlaybackState = -1;
  var revealFocusedControls = false;

  function ease(value) {
    value = Math.max(0, Math.min(1, value));
    return value * value * (3 - 2 * value);
  }

  function keyboardControlFocused() {
    var active = document.activeElement;
    return controls && controls.contains(active) && active.matches(':focus-visible');
  }

  function render() {
    frame = 0;
    if (revealFocusedControls) {
      revealFocusedControls = false;
      if (!reduced.matches && keyboardControlFocused()) {
        // Low controls must stop at the pin boundary before Work covers them.
        // On short screens the opening link can be above the header there.
        var offset = document.activeElement.getBoundingClientRect().top - hero.getBoundingClientRect().top;
        var target = Math.min(start, origin + Math.max(0, offset - 12));
        window.scrollTo({ top:target, behavior:'instant' });
      }
    }
    var travel = window.scrollY - start;
    var progress = Math.max(0, Math.min(1, travel / distance));
    // Playback still follows scroll position when visual movement is disabled.
    if (progress === lastProgress) return;
    lastProgress = progress;
    var travelEase = ease(progress);
    // Only transform and opacity change during scrolling; there is no canvas
    // render loop or inherited per-frame CSS variable.
    hero.style.transform = reduced.matches ? '' : 'translate3d(0,' +
      (-Math.min(140, distance * 0.2) * travelEase).toFixed(2) + 'px,0)';
    hero.style.opacity = reduced.matches ? '' : (1 - ease((progress - 0.3) / 0.7)).toFixed(4);
    // Covered controls must not remain in the keyboard navigation order, and a
    // control still in view must keep working: each goes inert once the work
    // panel has reached it, or once the hero has mostly faded.
    for (var i = 0; i < controlItems.length; i++) {
      controlItems[i].inert = !reduced.matches && (progress > 0.65 || travel > coverLimits[i]);
    }
    // Leave the heading in the accessibility tree when the panel covers it.
    if (cinema) cinema.inert = !reduced.matches && progress >= 0.98;
    // The player only needs coverage changes, not an event on every frame.
    // The preview must still resume while its control is usable.
    var previewCovered = progress >= 0.98 || !!(previewToggle && previewToggle.inert);
    var playbackState = progress >= 0.98 ? 2 : previewCovered ? 1 : 0;
    if (playbackState !== lastPlaybackState) {
      lastPlaybackState = playbackState;
      hero.dispatchEvent(new CustomEvent('hero:transition', { detail:{ progress:progress, previewCovered:previewCovered } }));
    }
  }

  function requestRender() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function measure() {
    if (frame) cancelAnimationFrame(frame);
    var headerHeight = header ? header.offsetHeight : 0;
    var openingHeight = opening.offsetHeight;
    var heroTop = hero.getBoundingClientRect().top;
    // Travel past the pin point at which the panel's top edge meets each control's bottom edge.
    coverLimits = controlItems.map(function (el) { return openingHeight - (el.getBoundingClientRect().bottom - heroTop); });
    distance = Math.max(1, Math.min(openingHeight, window.innerHeight - headerHeight));
    // On a short screen, let the complete opening scroll into view before pinning.
    var pinTop = Math.min(headerHeight, window.innerHeight - openingHeight);
    var sceneTop = scene.getBoundingClientRect().top + window.scrollY;
    origin = Math.max(0, sceneTop - headerHeight);
    start = sceneTop - pinTop;
    scene.style.setProperty('--hero-pin-top', pinTop + 'px');
    // A new viewport can move the pin boundary past a keyboard-focused control.
    revealFocusedControls = revealFocusedControls || keyboardControlFocused();
    lastProgress = -1;
    render();
  }

  function configure() {
    scene.classList.toggle('has-cinematic-transition', !reduced.matches);
    measure();
  }

  window.addEventListener('scroll', requestRender, { passive:true });
  window.addEventListener('resize', measure, { passive:true });
  window.addEventListener('pageshow', measure);
  if (controls) controls.addEventListener('focusin', function () {
    if (!keyboardControlFocused()) return;
    revealFocusedControls = true;
    requestRender();
  });
  hero.addEventListener('hero:reveal', function () {
    if (frame) cancelAnimationFrame(frame);
    window.scrollTo({ top:origin, behavior:'instant' });
    render();
  });
  hero.addEventListener('hero:playback', requestMeasure);
  function requestMeasure() { requestAnimationFrame(measure); }
  reduced.addEventListener('change', configure);
  if ('ResizeObserver' in window) {
    var observer = new ResizeObserver(measure);
    observer.observe(opening);
    if (header) observer.observe(header);
  }
  configure();
})();
