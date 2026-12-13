/* Looping preview, an explicitly opened, separately controlled showreel, and
   cues that open it at the second a project starts. */
(function () {
  'use strict';
  var scope = document.querySelector('.hero');
  if (!scope) return;
  var video = scope.querySelector('.hero__film');
  var preview = scope.querySelector('[data-preview-video]');
  var launch = scope.querySelector('[data-showreel-play]');
  var close = scope.querySelector('[data-showreel-close]');
  var cinema = scope.querySelector('[data-showreel]');
  var chapters = scope.querySelector('.hero-reel__chapters');
  var previewFrame = chapters && chapters.parentNode;
  var cues = [].slice.call(scope.querySelectorAll('[data-showreel-cue]'));
  var previewToggle = scope.querySelector('[data-preview-toggle]');
  var header = document.querySelector('.site-header');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!video || !preview || !launch) return;
  var playing = false;
  var opener = launch;
  var visible = true;
  var covered = false;
  var connection = navigator.connection;
  var previewFailed = false;
  var previewRequestVersion = 0;
  // The visitor's own pause of the silent loop; it outlives scrolling away.
  var previewHeld = false;
  video.controls = false;
  preview.muted = true;

  function updatePreview() {
    var settled = previewFailed || reduced.matches || !!(connection && connection.saveData);
    var canPlay = !settled && !previewHeld && !playing && !covered && !document.hidden && visible;
    var version = ++previewRequestVersion;
    scope.classList.toggle('is-settled', settled);
    if (previewToggle) {
      var word = previewHeld ? 'Play' : 'Pause';
      // A settled preview shows the still frame, so there is nothing to pause.
      previewToggle.hidden = settled;
      previewToggle.textContent = word;
      previewToggle.setAttribute('aria-label', word + ' the silent preview');
    }
    if (!canPlay) { preview.pause(); return; }
    var attempt = preview.play();
    if (attempt) attempt.catch(function (error) {
      // A stopped or superseded request cannot disable a later preview.
      if (version !== previewRequestVersion || (error && error.name === 'AbortError')) return;
      previewFailed = true;
      updatePreview();
    });
  }
  function showChapter() {
    if (!playing || !chapters) return;
    var active = cues[0];
    cues.forEach(function (cue) {
      if (video.currentTime >= Number(cue.getAttribute('data-showreel-cue'))) active = cue;
    });
    if (active && !active.hasAttribute('aria-current')) {
      cues.forEach(function (cue) { cue.removeAttribute('aria-current'); });
      active.setAttribute('aria-current', 'true');
    }
  }
  function revealPlayer() {
    if (playing) return;
    playing = true;
    scope.classList.add('is-started','is-playing');
    // Keep the same buttons, timestamps and opener when the film expands.
    if (chapters) cinema.appendChild(chapters);
    video.controls = true;
    if (close) close.hidden = false;
    updatePreview();
    scope.dispatchEvent(new CustomEvent('hero:playback', { detail:{ playing:true } }));
  }
  function focusVisible(control) {
    var visibleTop = (header ? header.getBoundingClientRect().bottom : 0) + 12;
    var box = control.getBoundingClientRect();
    if (box.top < visibleTop) {
      window.scrollBy({ top:box.top - visibleTop, behavior:'instant' });
    } else if (box.bottom > window.innerHeight - 12) {
      window.scrollBy({ top:box.bottom - window.innerHeight + 12, behavior:'instant' });
    }
    control.focus({ preventScroll:true });
  }
  function restoreCover(returnFocus) {
    // On phones the cover is taller than the player. Keep Projects in place
    // when the film closes underneath it, allowing for native scroll anchoring.
    var work = !returnFocus && document.getElementById('work');
    var top = work && work.getBoundingClientRect().top;
    playing = false;
    if (returnFocus) scope.dispatchEvent(new CustomEvent('hero:reveal'));
    video.pause();
    video.controls = false;
    if (chapters) {
      previewFrame.appendChild(chapters);
      cues.forEach(function (cue) { cue.removeAttribute('aria-current'); });
    }
    scope.classList.remove('is-started','is-playing');
    if (close) close.hidden = true;
    updatePreview();
    scope.dispatchEvent(new CustomEvent('hero:playback', { detail:{ playing:false } }));
    if (work) {
      var shift = work.getBoundingClientRect().top - top;
      if (Math.abs(shift) >= 1) window.scrollBy({ top:shift, behavior:'instant' });
    }
    if (returnFocus) focusVisible(scope.contains(opener) ? opener : launch);
    opener = launch;
  }
  // A cue passes the second its project starts at; the launch button passes
  // nothing and the film carries on from wherever it was left.
  function seek(at) {
    function apply() { try { video.currentTime = at; } catch (error) { /* not seekable yet */ } }
    apply();
    // With preload="none" the file has no timeline before the first play.
    if (video.readyState < 1) video.addEventListener('loadedmetadata', apply, { once:true });
  }
  function open(control, at) {
    if (!playing) {
      opener = control;
      scope.dispatchEvent(new CustomEvent('hero:reveal'));
      revealPlayer();
      if (close) focusVisible(close);
    }
    if (typeof at === 'number' && isFinite(at)) seek(at);
    showChapter();
    var attempt = video.play();
    if (attempt) attempt.catch(function () { if (playing) video.controls = true; });
  }
  launch.addEventListener('click', function () { open(launch); });
  if (previewToggle) previewToggle.addEventListener('click', function () {
    previewHeld = !previewHeld;
    updatePreview();
  });
  cues.forEach(function (cue) {
    cue.addEventListener('click', function () { open(cue, parseFloat(cue.getAttribute('data-showreel-cue'))); });
  });
  video.addEventListener('timeupdate', showChapter);
  video.addEventListener('play', function () {
    // A queued play event may arrive after Close has already paused the video.
    if (!video.paused) revealPlayer();
  });
  video.addEventListener('ended', function () { restoreCover(scope.contains(document.activeElement)); });
  if (close) close.addEventListener('click', function () { restoreCover(true); });
  // On document: focus inside the native video controls does not always
  // deliver keydown to the hero.
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && playing && !document.fullscreenElement) restoreCover(true);
  });
  if (connection && typeof connection.addEventListener === 'function') {
    connection.addEventListener('change', updatePreview);
  }
  scope.addEventListener('hero:transition', function (event) {
    var nextCovered = event.detail.progress > 0.12;
    if (covered !== nextCovered) {
      covered = nextCovered;
      updatePreview();
    }
    if (event.detail.progress >= 0.98 && playing) restoreCover(false);
  });
  reduced.addEventListener('change', updatePreview);
  document.addEventListener('visibilitychange', updatePreview);
  if ('IntersectionObserver' in window) {
    var previewObserver;
    var observedHeaderHeight = -1;
    function observePreview() {
      var height = header ? header.offsetHeight : 0;
      if (height === observedHeaderHeight) return;
      observedHeaderHeight = height;
      if (previewObserver) previewObserver.disconnect();
      // IntersectionObserver margins are immutable; rebuild only when the
      // responsive header height actually changes.
      var observer = new IntersectionObserver(function (entries) {
        if (previewObserver !== observer) return;
        visible = entries[0].isIntersecting;
        updatePreview();
      }, { rootMargin:'-' + height + 'px 0px 0px' });
      previewObserver = observer;
      observer.observe(preview);
    }
    observePreview();
    if (header && 'ResizeObserver' in window) {
      new ResizeObserver(observePreview).observe(header);
    } else if (header) {
      window.addEventListener('resize', observePreview, { passive:true });
    }
  }
  updatePreview();
})();
