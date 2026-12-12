/* Ray: the credits theme gets one play/pause button in place of the native
   audio controls. The film (the hero player, feature.js) and the theme never
   play at the same time. The scene stills are play-from cues of feature.js. */
(function () {
  var page = document.querySelector('.ft.ray');
  var holder = page ? page.querySelector('[data-ray-theme]') : null;
  var audio = holder ? holder.querySelector('audio') : null;
  if (!audio) return;

  function fmt(t) {
    t = Math.max(0, Math.floor(t));
    return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
  }
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 4.5v15l12-7.5L7 4.5Z"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z"/></svg>';

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ray-theme__btn';
  btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML = '<span class="ray-theme__icon">' + PLAY + '</span><span>Credits theme</span>' +
    '<span class="ray-theme__bar" aria-hidden="true"><span></span></span><span class="ray-theme__time">0:22</span>';
  var icon = btn.querySelector('.ray-theme__icon');
  var bar = btn.querySelector('.ray-theme__bar');
  var time = btn.querySelector('.ray-theme__time');
  audio.removeAttribute('controls');
  audio.hidden = true;
  holder.appendChild(btn);
  var failure = document.createElement('p');
  failure.className = 'ft-cap';
  failure.setAttribute('role', 'alert');
  failure.hidden = true;
  holder.appendChild(failure);

  function state(on) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    icon.innerHTML = on ? PAUSE : PLAY;
  }
  function failed(error) {
    if (error && error.name === 'AbortError') return;
    audio.pause();
    state(false);
    var link = document.createElement('a');
    link.href = audio.src;
    link.textContent = 'open the audio file';
    failure.textContent = 'The theme could not play. Try again or ';
    failure.appendChild(link);
    failure.hidden = false;
  }
  btn.addEventListener('click', function () {
    if (audio.paused) {
      failure.hidden = true;
      if (audio.error) audio.load();
      var p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(failed);
    } else {
      audio.pause();
    }
  });
  audio.addEventListener('error', failed);
  audio.addEventListener('play', function () { state(true); });
  audio.addEventListener('pause', function () { state(false); });
  audio.addEventListener('ended', function () {
    state(false);
    bar.style.setProperty('--p', '0%');
    time.textContent = '0:22';
  });
  audio.addEventListener('timeupdate', function () {
    var d = audio.duration || 21.5;
    bar.style.setProperty('--p', (audio.currentTime / d * 100).toFixed(1) + '%');
    time.textContent = fmt(Math.max(0, d - audio.currentTime) + 0.5);
  });
})();
