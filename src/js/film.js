/* Pressing any [data-film] link opens the film in colour over the whole window.
   Without JavaScript the same link opens the video file. */
(() => {
  'use strict';
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let cinema = null;
  let shutting = false;

  // The window goes back into whatever was pressed.
  async function shut() {
    if (shutting) return;
    shutting = true;
    cinema.querySelector('video')?.pause();
    if (!still.matches && cinema.animate) {
      await cinema.animate([{ clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' }, { clipPath: cinema.style.getPropertyValue('--from') }],
        { duration: 260, easing: 'steps(4, jump-none)' }).finished.catch(() => {});
    }
    cinema.close();
    shutting = false;
  }

  function build() {
    cinema = document.createElement('dialog');
    cinema.className = 'cinema';
    cinema.setAttribute('aria-labelledby', 'cinema-title');
    cinema.innerHTML = '<div class="cinema__bar"><b id="cinema-title"></b><a class="cinema__out" target="_blank" rel="noopener" hidden>Open on YouTube</a><button class="cinema__close" type="button">Close</button></div>';
    cinema.querySelector('button').addEventListener('click', shut);
    cinema.querySelector('.cinema__out').addEventListener('click', shut);
    cinema.addEventListener('cancel', event => { event.preventDefault(); shut(); });
    cinema.addEventListener('close', () => {
      cinema.querySelector('video, iframe')?.remove();
      if (history.state?.film) history.back();
    });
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

  // The back button and the back gesture close the film, not the page.
  addEventListener('popstate', () => { if (cinema?.open) shut(); });

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-film]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (typeof HTMLDialogElement === 'undefined') return;
    event.preventDefault();
    if (!cinema) build();
    document.dispatchEvent(new CustomEvent('site:quiet'));
    cinema.querySelector('b').textContent = link.dataset.film;
    cinema.append(screen(link));
    const out = cinema.querySelector('.cinema__out');
    out.hidden = !link.dataset.youtube;
    out.href = link.href;
    // The window opens from whatever was pressed.
    const box = link.getBoundingClientRect();
    const at = (x, y) => `${(x / innerWidth * 100).toFixed(1)}% ${(y / innerHeight * 100).toFixed(1)}%`;
    cinema.style.setProperty('--from', `polygon(${at(box.left, box.top)}, ${at(box.right, box.top)}, ${at(box.right, box.bottom)}, ${at(box.left, box.bottom)})`);
    cinema.showModal();
    history.pushState({ film: true }, '');
    const video = cinema.querySelector('video');
    video?.focus();
    // The still opens first, then the film starts. Loading it here, during the
    // press, is what lets Safari start it a moment later.
    video?.load();
    const start = () => { if (video?.isConnected) video.play().catch(() => { /* the controls stay visible */ }); };
    if (still.matches) start(); else cinema.addEventListener('animationend', start, { once: true });
  });
})();
