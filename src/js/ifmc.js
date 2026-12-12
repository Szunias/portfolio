/* IFMC reels: each score plays on its own over the loudness of the published
   track. The range input is the accessible scrubber; a cue button starts three
   seconds before its moment so the change is heard arriving. Nothing loads
   until the reader asks for it, and only one thing sounds at a time: starting
   a reel or film pauses its neighbours through feature.js. */
(function () {
  var reels = [].slice.call(document.querySelectorAll('[data-reel]'));
  if (!reels.length) return;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var LEAD = 3;
  function fmt(t) {
    t = Math.max(0, Math.floor(t || 0));
    return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
  }

  reels.forEach(function (reel) {
    var audio = reel.querySelector('audio');
    var btn = reel.querySelector('[data-play]');
    var label = reel.querySelector('[data-play-label]');
    var timeEl = reel.querySelector('[data-time]');
    var scrub = reel.querySelector('.if-scrub');
    var dur = Number(reel.getAttribute('data-dur')) || 0;
    var film = reel.closest('.if-film') || reel;
    if (!audio || !btn || !label || !timeEl || !scrub || !dur) return;
    var cues = [].slice.call(film.querySelectorAll('[data-at]'));
    var ticks = [].slice.call(reel.querySelectorAll('[data-tick]'));
    var pending = null;
    var raf = 0;
    // A clicked cue seeks to LEAD seconds before its own data-at, so during
    // the lead-in "last cue at or before t" below still resolves to the
    // previous cue. Pin the clicked index instead, until playback reaches
    // its moment (then the normal scan below picks it up on its own) or the
    // scrubber is moved by hand.
    var pinned = null;

    var failure = document.createElement('p');
    failure.className = 'ft-cap';
    failure.setAttribute('role', 'alert');
    failure.hidden = true;
    reel.appendChild(failure);
    audio.removeAttribute('controls');
    reel.classList.add('is-live');
    film.classList.add('is-live');

    function paint(t) {
      reel.style.setProperty('--pos', Math.max(0, Math.min(1, t / dur)).toFixed(4));
      timeEl.textContent = fmt(t);
      scrub.value = String(Math.round(t));
      scrub.setAttribute('aria-valuetext', fmt(t) + ' of ' + fmt(dur));
      if (pinned !== null && Number(cues[pinned].getAttribute('data-at')) <= t + 0.05) pinned = null;
      var now = pinned === null ? -1 : pinned;
      if (pinned === null && reel.classList.contains('is-started')) {
        cues.forEach(function (c, i) { if (Number(c.getAttribute('data-at')) <= t + 0.05) now = i; });
      }
      cues.forEach(function (c, i) {
        var li = c.closest('li') || c;
        li.classList.toggle('is-now', i === now);
      });
      ticks.forEach(function (tk, i) { tk.classList.toggle('is-now', i === now); });
    }

    function loop() {
      paint(audio.currentTime);
      if (!audio.paused && !(mq && mq.matches)) raf = window.requestAnimationFrame(loop);
    }

    function failed(error) {
      if (error && error.name === 'AbortError') return;
      audio.pause();
      stopped();
      var link = document.createElement('a');
      link.href = audio.src;
      link.textContent = 'open the audio file';
      failure.textContent = 'The score could not play. Try again or ';
      failure.appendChild(link);
      failure.hidden = false;
    }

    function start() {
      reel.classList.add('is-started');
      failure.hidden = true;
      if (audio.error) audio.load();
      var p = audio.play();
      if (p && p.catch) p.catch(failed);
    }

    function seek(t, play) {
      t = Math.max(0, Math.min(dur, t));
      reel.classList.add('is-started');
      if (audio.readyState < 1) pending = t;
      try { audio.currentTime = t; } catch (e) { pending = t; }
      paint(t);
      if (play) start();
    }

    btn.addEventListener('click', function () {
      if (audio.paused) start(); else audio.pause();
    });
    scrub.addEventListener('input', function () { pinned = null; seek(Number(scrub.value), false); });
    // A vertical swipe that starts on the waveform moves the range before the
    // browser hands the gesture to scrolling; put the position back.
    var held = null;
    var heldStarted = false;
    scrub.addEventListener('pointerdown', function () {
      held = scrub.value;
      heldStarted = reel.classList.contains('is-started');
    }, true);
    scrub.addEventListener('pointerup', function () { held = null; });
    scrub.addEventListener('pointercancel', function () {
      if (held !== null) {
        scrub.value = held;
        pinned = null;
        seek(Number(held), false);
        // seek() marks the reel as started; a cancelled swipe did not start it.
        if (!heldStarted) reel.classList.remove('is-started');
      }
      held = null;
    });
    cues.forEach(function (c, i) {
      c.addEventListener('click', function () { pinned = i; seek(Number(c.getAttribute('data-at')) - LEAD, true); });
    });

    audio.addEventListener('loadedmetadata', function () {
      if (pending !== null) { audio.currentTime = pending; pending = null; }
    });
    audio.addEventListener('play', function () {
      if (audio.paused) return;
      btn.classList.add('is-playing');
      label.textContent = 'Pause';
      window.cancelAnimationFrame(raf);
      if (!(mq && mq.matches)) loop();
    });
    audio.addEventListener('error', failed);
    if (mq && mq.addEventListener) mq.addEventListener('change', function () {
      window.cancelAnimationFrame(raf);
      if (!audio.paused) loop();
    });
    audio.addEventListener('timeupdate', function () {
      if (mq && mq.matches) paint(audio.currentTime);
    });
    function stopped() {
      window.cancelAnimationFrame(raf);
      btn.classList.remove('is-playing');
      label.textContent = 'Play the score';
      paint(audio.currentTime);
    }
    audio.addEventListener('pause', stopped);
    audio.addEventListener('ended', stopped);

    paint(0);
  });
})();
