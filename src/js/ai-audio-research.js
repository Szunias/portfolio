/* AI Audio Research: the sample table turns its native audio players into
   one play button per sample, with one sample playing at a time. Without this
   script the table keeps plain audio players; nothing plays until the reader
   presses a button. */
(function () {
  var matrix = document.querySelector('.ar [data-ar-matrix]');
  if (!matrix) return;
  var players = Array.prototype.slice.call(matrix.querySelectorAll('audio'));

  var status = document.querySelector('[data-ar-status]');
  var request = 0;

  // Native controls and the feature hero enter here too. A decorative muted
  // poster loop is not a request to take over the listening comparison.
  function stopOthers(except) {
    var films = [].slice.call(document.querySelectorAll('video:not([data-poster-loop])'));
    players.concat(films).forEach(function (other) {
      if (other !== except && !other.paused) other.pause();
    });
  }
  document.addEventListener('play', function (e) {
    var media = e.target;
    if (!media || media.paused) return;
    if (players.indexOf(media) !== -1) stopOthers(media);
    else if (media.tagName === 'VIDEO' && !media.hasAttribute('data-poster-loop')) {
      ++request;
      if (status) status.textContent = '';
      stopOthers(media);
    }
  }, true);

  players.forEach(function (a) {
    if (!a.parentNode) return;
    var label = a.getAttribute('aria-label') || 'sample';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ar-play';
    btn.setAttribute('aria-label', 'Play ' + label);
    btn.innerHTML = '<span class="ar-play__icon" aria-hidden="true"></span>';
    a.removeAttribute('controls');
    a.hidden = true;
    a.parentNode.insertBefore(btn, a);

    function progress() {
      if (a.paused) return;
      var d = a.duration;
      btn.style.setProperty('--p', d && isFinite(d) ? (a.currentTime / d).toFixed(3) : '0');
      requestAnimationFrame(progress);
    }
    function off() {
      btn.classList.remove('is-playing');
      btn.setAttribute('aria-label', 'Play ' + label);
      btn.style.setProperty('--p', '0');
    }
    var lastRequest = 0;
    function failed(error, id) {
      if (!status || !id || id !== request || (error && error.name === 'AbortError')) return;
      var link = document.createElement('a');
      link.href = a.getAttribute('src');
      link.textContent = 'Open the audio file';
      status.textContent = label + ' could not play. ';
      status.appendChild(link);
      off();
    }
    btn.addEventListener('click', function () {
      var id = lastRequest = ++request;
      if (status) status.textContent = '';
      if (!a.paused) { a.pause(); return; }
      stopOthers(a);
      try { a.currentTime = 0; } catch (e) { /* not loaded yet */ }
      try {
        var p = a.play();
        if (p && p.catch) p.catch(function (error) { failed(error, id); });
      } catch (error) { failed(error, id); }
    });
    a.addEventListener('error', function () { failed(null, lastRequest); });
    a.addEventListener('play', function () {
      btn.classList.add('is-playing');
      btn.setAttribute('aria-label', 'Stop ' + label);
      progress();
    });
    a.addEventListener('pause', off);
    a.addEventListener('ended', off);
  });
})();
