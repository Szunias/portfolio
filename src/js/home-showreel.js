/* The homepage player: a silent looping cover, one film with sound, and the
   frames under it. Each a[data-clip] names a recording: a local file in href,
   or a YouTube id in data-yt, and data-t, the second it starts from. The launch
   button plays the first clip, and closing the film returns to its cover.
   Without JavaScript the frames open the recordings themselves. */
(function () {
  'use strict';
  var scope = document.querySelector('.hero');
  if (!scope) return;
  var video = scope.querySelector('.hero__film');
  var preview = scope.querySelector('[data-preview-video]');
  var launch = scope.querySelector('[data-showreel-play]');
  var close = scope.querySelector('[data-showreel-close]');
  var clips = [].slice.call(scope.querySelectorAll('[data-clip]'));
  var nowName = scope.querySelector('[data-now-name]');
  var nowNote = scope.querySelector('[data-now-note]');
  var nowLink = scope.querySelector('[data-now-link]');
  var header = document.querySelector('.site-header');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!video || !preview || !launch) return;
  var playing = false;
  var loaded = clips[0] ? file(clips[0]) : null;
  var frame = null;
  var opener = launch;
  var visible = true;
  var covered = false;
  var connection = navigator.connection;
  var previewFailed = false;
  var previewRequestVersion = 0;
  video.controls = false;
  preview.muted = true;

  function updatePreview() {
    var settled = previewFailed || reduced.matches || !!(connection && connection.saveData);
    var canPlay = !settled && !playing && !covered && !document.hidden && visible;
    var version = ++previewRequestVersion;
    scope.classList.toggle('is-settled', settled);
    if (!canPlay) { preview.pause(); return; }
    var attempt = preview.play();
    if (attempt) attempt.catch(function (error) {
      // A stopped or superseded request cannot disable a later preview.
      if (version !== previewRequestVersion || (error && error.name === 'AbortError')) return;
      previewFailed = true;
      updatePreview();
    });
  }
  function file(clip) { return clip.getAttribute('href').split('#')[0]; }
  function nameOf(clip) { return clip.querySelector('.clip__name').lastChild.textContent.trim(); }
  // The line under the stage and the marked frame always describe one clip.
  function describe(clip) {
    clips.forEach(function (item) {
      if (item === clip) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    if (nowName) nowName.textContent = nameOf(clip);
    if (nowNote) nowNote.textContent = clip.getAttribute('data-note');
    if (nowLink) {
      nowLink.href = clip.getAttribute('data-page');
      nowLink.textContent = clip.getAttribute('data-page').charAt(0) === '#' ? 'All projects' : 'How I made it';
    }
  }
  function removeFrame() {
    if (frame) frame.remove();
    frame = null;
    video.hidden = false;
  }
  function load(clip) {
    var id = clip.getAttribute('data-yt');
    removeFrame();
    if (id) {
      video.pause();
      video.hidden = true;
      frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&start=' + Math.floor(clip.getAttribute('data-t'));
      frame.title = nameOf(clip) + ', with sound';
      frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      frame.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
      frame.setAttribute('allowfullscreen', '');
      video.parentElement.appendChild(frame);
      return;
    }
    if (loaded === file(clip)) return;
    loaded = file(clip);
    video.removeAttribute('poster');
    video.setAttribute('aria-label', nameOf(clip) + ', with sound');
    video.src = loaded;
  }
  function revealPlayer() {
    if (playing) return;
    playing = true;
    scope.classList.add('is-started','is-playing');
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
    removeFrame();
    if (clips[0]) describe(clips[0]);
    scope.classList.remove('is-started','is-playing');
    if (close) close.hidden = true;
    updatePreview();
    scope.dispatchEvent(new CustomEvent('hero:playback', { detail:{ playing:false } }));
    if (work) {
      var shift = work.getBoundingClientRect().top - top;
      if (Math.abs(shift) >= 1) window.scrollBy({ top:shift, behavior:'instant' });
    }
    if (returnFocus) focusVisible(opener);
    opener = launch;
  }
  function seek(at) {
    function apply() { try { video.currentTime = at; } catch (error) { /* not seekable yet */ } }
    apply();
    // With preload="none" the file has no timeline before the first play.
    if (video.readyState < 1) video.addEventListener('loadedmetadata', apply, { once:true });
  }
  // The launch button passes no clip: the first film carries on from where it was left.
  function open(clip) {
    var target = clip || clips[0];
    var resume = !clip && target && loaded === file(target);
    if (target) { load(target); describe(target); }
    if (!playing) {
      opener = clip || launch;
      scope.dispatchEvent(new CustomEvent('hero:reveal'));
      revealPlayer();
      if (close && !clip) focusVisible(close);
    } else if (clip) {
      opener = clip;
      // On a phone held sideways the frames sit below the film.
      scope.dispatchEvent(new CustomEvent('hero:reveal'));
    }
    if (frame) return;
    if (target && !resume) seek(Number(target.getAttribute('data-t')));
    var attempt = video.play();
    if (attempt) attempt.catch(function () { if (playing) video.controls = true; });
  }
  launch.addEventListener('click', function () { open(); });
  clips.forEach(function (clip) {
    clip.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(clip);
    });
  });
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
    var nextCovered = event.detail.previewCovered;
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
