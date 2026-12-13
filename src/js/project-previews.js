/* Each row is a normal link. A fine pointer gets a larger, silent preview. */
(function () {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const wide = window.matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');
  const connection = navigator.connection;
  const cards = Array.from(document.querySelectorAll('.wcard'));
  const board = document.querySelector('.work-browser');
  const stage = document.querySelector('.work-stage');
  const link = card => card.querySelector('a') || card;
  let active, current, pending, cut;
  let version = 0;

  function stop() {
    version++;
    window.clearTimeout(pending);
    if (!current) return;
    current.surface.classList.remove('is-previewing');
    current.video.pause();
    current = null;
  }

  function show(card) {
    if (!stage || !wide.matches || card === active) return;
    if (active) active.classList.remove('is-active');
    active = card;
    active.classList.add('is-active');
    const media = card.querySelector('.wcard__media').cloneNode(true);
    const movie = media.querySelector('video');
    if (movie) watch(movie);
    const image = media.querySelector('img');
    image.sizes = '(min-width: 1480px) 690px, 48vw';
    const target = document.createElement('a');
    target.href = link(card).href;
    target.tabIndex = -1;
    const title = document.createElement('span');
    title.className = 'stage-title';
    title.textContent = card.querySelector('.wcard__name').textContent;
    target.append(media, title);
    const note = document.createElement('p');
    note.textContent = card.querySelector('.wcard__desc').textContent;
    stage.replaceChildren(target, note);
  }

  function allowed() {
    return !reduced.matches && !document.hidden && !(connection && connection.saveData);
  }

  function queue(card) {
    stop();
    show(card);
    if (!allowed()) return;
    const surface = stage && wide.matches ? stage : card;
    const video = surface.querySelector('[data-card-preview]');
    if (!video) return;
    const request = version;
    current = { card, surface, video };
    pending = window.setTimeout(() => {
      if (request !== version) return;
      if (!allowed()) { stop(); return; }
      video.muted = true;
      if (video.currentTime) video.currentTime = 0;
      if (!video.getAttribute('src')) video.src = video.dataset.src;
      const playing = video.play();
      if (playing) playing.catch(() => { if (request === version) stop(); });
    }, 180);
  }

  function watch(video) {
    video.addEventListener('playing', () => {
      if (current && current.video === video && allowed()) current.surface.classList.add('is-previewing');
      else video.pause();
    });
    const finish = () => { if (current && current.video === video) stop(); };
    video.addEventListener('error', finish);
    video.addEventListener('ended', finish);
    video.addEventListener('timeupdate', () => { if (video.currentTime >= 4.8) finish(); });
  }

  cards.forEach(card => {
    const video = card.querySelector('[data-card-preview]');
    if (video) watch(video);
    card.addEventListener('pointerenter', event => {
      if (fine.matches && event.pointerType !== 'touch') queue(card);
    });
    card.addEventListener('pointerleave', () => {
      if (current && current.card === card && !link(card).matches(':focus-visible')) stop();
    });
    link(card).addEventListener('focus', () => { if (link(card).matches(':focus-visible')) queue(card); });
    link(card).addEventListener('blur', () => { if (current && current.card === card) stop(); });
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting && current && entry.target === current.card) stop();
        else if (entry.isIntersecting && !current && link(entry.target).matches(':focus-visible')) queue(entry.target);
      });
    });
    cards.forEach(card => observer.observe(card));
  }
  if (connection && typeof connection.addEventListener === 'function') {
    connection.addEventListener('change', () => { if (connection.saveData) stop(); });
  }
  reduced.addEventListener('change', stop);
  fine.addEventListener('change', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  if (!board || !stage) return;
  const filters = document.querySelector('.work-filters');
  const buttons = Array.from(filters.querySelectorAll('button'));
  const count = document.querySelector('[data-project-count]');
  const heading = document.getElementById('work');
  let chosen = 0;

  function layout() {
    stop();
    board.classList.toggle('is-wide', wide.matches);
    if (wide.matches) show(cards.find(card => !card.hidden));
    else {
      if (active) active.classList.remove('is-active');
      active = null;
      stage.replaceChildren();
    }
  }

  function select(index, animate) {
    const kind = buttons[index].dataset.filter;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    cards.forEach(card => { card.hidden = kind !== 'work' && kind !== card.dataset.kind; });
    board.dataset.section = kind;
    count.textContent = cards.filter(card => !card.hidden).length + ' projects';
    layout();
    board.classList.remove('is-cutting');
    window.clearTimeout(cut);
    if (animate && !reduced.matches && chosen !== index) {
      board.style.setProperty('--direction', index > chosen ? '1' : '-1');
      void board.offsetWidth;
      board.classList.add('is-cutting');
      cut = window.setTimeout(() => board.classList.remove('is-cutting'), 510);
    }
    chosen = index;
  }

  function fromHash() {
    const index = buttons.findIndex(button => location.hash === '#' + button.dataset.filter);
    if (index < 0) return;
    select(index, false);
    if (index) {
      buttons[index].focus({ preventScroll: true });
    }
  }

  filters.hidden = false;
  // Without JS #tools points straight at the first tool, even in a long list.
  document.getElementById('tools').removeAttribute('id');
  // Share the Projects scroll target across filters. Native navigation then
  // handles direct links, repeat clicks and the visitor's motion preference.
  buttons.forEach(button => {
    if (button.dataset.filter === 'work') return;
    const anchor = document.createElement('span');
    anchor.id = button.dataset.filter;
    anchor.className = 'work-anchor';
    heading.prepend(anchor);
  });
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      select(index, true);
      history.replaceState(null, '', '#' + button.dataset.filter);
    });
  });
  wide.addEventListener('change', layout);
  window.addEventListener('hashchange', fromHash);
  select(0, false);
  fromHash();
})();
