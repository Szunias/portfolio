/* Pressing any [data-film] link opens the film in colour over the whole window.
   Without JavaScript the same link opens the video file. */
(() => {
  'use strict';
  let cinema = null;

  function build() {
    cinema = document.createElement('dialog');
    cinema.className = 'cinema';
    cinema.setAttribute('aria-labelledby', 'cinema-title');
    cinema.innerHTML = '<div class="cinema__bar"><b id="cinema-title"></b><button class="cinema__close" type="button">Close</button></div>';
    cinema.querySelector('button').addEventListener('click', () => cinema.close());
    cinema.addEventListener('close', () => cinema.querySelector('video, iframe')?.remove());
    document.body.append(cinema);
  }

  function screen(link) {
    const youtube = link.dataset.youtube;
    if (youtube) {
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtube)}?autoplay=1&rel=0`;
      frame.allow = 'autoplay; fullscreen; picture-in-picture';
      frame.title = link.dataset.film;
      return frame;
    }
    const video = document.createElement('video');
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    if (link.dataset.poster) video.poster = link.dataset.poster;
    video.src = link.href;
    if (link.dataset.captions) {
      const track = document.createElement('track');
      Object.assign(track, { kind: 'captions', srclang: 'en', label: 'English', src: link.dataset.captions, default: true });
      video.append(track);
    }
    return video;
  }

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-film]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (typeof HTMLDialogElement === 'undefined') return;
    event.preventDefault();
    if (!cinema) build();
    document.dispatchEvent(new CustomEvent('site:quiet'));
    cinema.querySelector('b').textContent = link.dataset.film;
    cinema.append(screen(link));
    // The window opens from whatever was pressed.
    const box = link.getBoundingClientRect();
    const at = (x, y) => `${(x / innerWidth * 100).toFixed(1)}% ${(y / innerHeight * 100).toFixed(1)}%`;
    cinema.style.setProperty('--from', `polygon(${at(box.left, box.top)}, ${at(box.right, box.top)}, ${at(box.right, box.bottom)}, ${at(box.left, box.bottom)})`);
    cinema.showModal();
    const video = cinema.querySelector('video');
    video?.play().catch(() => { /* the controls stay visible */ });
    video?.focus();
  });
})();
