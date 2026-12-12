/* Feature pages (feature.css): the hero becomes the real player in place.
   The hero's [data-ft-stage] holds a silent loop (poster-loop.js) or a still.
   Every a[data-ft-play] on the page names the full recording, with data-t
   naming the second it starts from: the hero's "Watch with sound" and the
   play-from cues in the text. A local recording is linked by href; a YouTube
   one carries data-ft-yt="<video id>" and links to the YouTube page. A press
   replaces the stage with that recording, with its controls and sound, starts
   it at data-t; a cue lower on the page brings the hero back into view first.
   Nothing else ever starts sound. Without JavaScript the links open the
   recording itself. */
(function () {
  'use strict';
  var stage = document.querySelector('.ft [data-ft-stage]');
  var links = [].slice.call(document.querySelectorAll('.ft a[data-ft-play]'));
  if (!stage || !links.length) return;
  var hero = stage.closest('.ft-hero') || stage;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var film = null;

  function clearStage() {
    [].slice.call(stage.children).forEach(function (child) {
      if (child.tagName === 'VIDEO') {
        child.pause();
        child.removeAttribute('src');
        child.load();
      }
      child.remove();
    });
  }

  // Which recording a link names: a YouTube id, or the local file without its #t.
  function source(link) {
    return link.getAttribute('data-ft-yt') || link.getAttribute('href').split('#')[0];
  }

  function open(link, t) {
    // A page can cue more than one recording (HUSHABYE: the newest update in the
    // hero, an older one for the chapters); a different one replaces the player.
    if (film && film.getAttribute('data-ft-source') === source(link)) return film;
    var loop = stage.querySelector('video[data-poster-loop]');
    var label = link.getAttribute('aria-label') || stage.getAttribute('data-ft-label') || 'Recording with sound';
    var yt = link.getAttribute('data-ft-yt');
    if (yt) {
      film = document.createElement('iframe');
      // enablejsapi=1 lets a later cue seek this player through postMessage.
      film.src = 'https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=1&rel=0&enablejsapi=1&start=' + Math.floor(t);
      film.title = label;
      film.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      film.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
      film.setAttribute('allowfullscreen', '');
    } else {
      film = document.createElement('video');
      film.controls = true;
      film.playsInline = true;
      // play() follows at once; metadata keeps a 50 MB file from being read far ahead.
      film.preload = 'metadata';
      if (loop && loop.getAttribute('poster')) film.poster = loop.getAttribute('poster');
      var still = stage.querySelector('img');
      if (!film.poster && still) film.poster = still.currentSrc || still.src;
      film.setAttribute('aria-label', label);
      film.src = link.getAttribute('href').split('#')[0];
    }
    film.className = 'ft-hero__film';
    film.setAttribute('data-ft-source', source(link));
    clearStage();
    stage.appendChild(film);
    hero.classList.add('is-film');
    return film;
  }

  function command(frame, func, args) {
    frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), YT);
  }

  function play(link) {
    var t = Number(link.getAttribute('data-t')) || 0;
    var opened = !!film && film.getAttribute('data-ft-source') === source(link);
    var video = open(link, t);
    if (video.tagName === 'IFRAME') filmStarts(video);
    else pauseOthers(video);
    // A hero cue normally plays in place; on a phone the stage can sit partly
    // below the fold, and then it is scrolled into view like any other cue.
    var box = stage.getBoundingClientRect();
    var bar = document.querySelector('.site-header');
    var clear = bar ? bar.getBoundingClientRect().bottom : 0;
    var offscreen = !hero.contains(link) || box.top < clear - 1 || box.bottom > window.innerHeight;
    if (video.tagName === 'IFRAME') {
      // A fresh embed already starts at t; a loaded one is moved there.
      if (opened) { command(video, 'seekTo', [t, true]); command(video, 'playVideo'); }
      if (offscreen) stage.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
      video.focus({ preventScroll: true });
      return;
    }
    var seek = function () {
      try { video.currentTime = t; } catch (err) {}
    };
    // Before metadata this only sets the start position; set it again once seeking works.
    seek();
    if (video.readyState < 1) video.addEventListener('loadedmetadata', seek, { once: true });
    var started = video.play();
    if (started && typeof started.catch === 'function') started.catch(function () {});
    if (offscreen) stage.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
    video.focus({ preventScroll: true });
  }

  // The hero and a second facade can both be playing YouTube frames. The
  // cross-origin player reports subsequent play/resume via a listening handshake.
  var YT = 'https://www.youtube-nocookie.com';
  var films = [];

  function post(film, msg) {
    msg.id = film.id;
    msg.channel = 'widget';
    if (film.frame.contentWindow) film.frame.contentWindow.postMessage(JSON.stringify(msg), YT);
  }

  function pauseOthers(active) {
    document.querySelectorAll('audio, video:not([data-poster-loop])').forEach(function (media) {
      if (media !== active && !media.paused) media.pause();
    });
    films.forEach(function (entry) {
      if (entry.frame === active) return;
      window.clearTimeout(entry.settle);
      post(entry, { event: 'command', func: 'pauseVideo', args: [] });
    });
  }

  function register(frame) {
    var film = { frame: frame, id: films.length + 1, state: -1, heard: false, hello: 0, settle: 0 };
    films.push(film);
    frame.addEventListener('load', function () {
      var tries = 0;
      function hello() {
        if (film.heard || tries++ >= 40) { window.clearInterval(film.hello); return; }
        post(film, { event: 'listening' });
      }
      film.heard = false;
      window.clearInterval(film.hello);
      film.hello = window.setInterval(hello, 250);
      hello();
    });
  }

  function filmStarts(frame) {
    if (!films.some(function (entry) { return entry.frame === frame; })) register(frame);
    pauseOthers(frame);
  }

  document.addEventListener('play', function (e) {
    if (!e.target.paused && !e.target.hasAttribute('data-poster-loop')) pauseOthers(e.target);
  }, true);
  document.addEventListener('feature:embed', function (event) { filmStarts(event.target); });

  window.addEventListener('message', function (e) {
    if (e.origin !== YT || !films.length) return;
    var film = null;
    films.forEach(function (f) { if (f.frame.contentWindow === e.source) film = f; });
    if (!film) return;
    var data = e.data;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (err) { return; }
    }
    var info = data && data.info;
    if (!info || typeof info.playerState !== 'number') return;
    film.heard = true;
    if (film.state === info.playerState) return;
    film.state = info.playerState;
    window.clearTimeout(film.settle);
    film.settle = window.setTimeout(function () { if (film.state === 1) pauseOthers(film.frame); }, 50);
  });

  links.forEach(function (link) {
    link.setAttribute('role', 'button');
    link.addEventListener('click', function (e) {
      // A modified click keeps the browser's own behaviour (open the file elsewhere).
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      play(link);
    });
    link.addEventListener('keydown', function (e) {
      if (e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) link.click();
    });
  });
})();
