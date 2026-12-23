/* The projects page. Sound, Music and Code show only the matching projects and
   can be shared as links (projects.html#music). The straight grid is then cut
   by hand: every shared corner is moved a little, so neighbours still meet. */
(() => {
  'use strict';
  const quilt = document.querySelector('[data-quilt]');
  if (!quilt) return;
  const items = [...quilt.children];
  const views = [...document.querySelectorAll('[data-view]')];
  const status = document.querySelector('[data-quilt-status]');
  const PAD = 26;

  function shift(row, column, salt) {
    const value = Math.sin(row * 127.1 + column * 311.7 + salt * 74.7) * 43758.5453;
    return (value - Math.floor(value)) * 2 - 1;
  }

  function cut() {
    const shown = items.filter(item => !item.hidden);
    quilt.style.gridTemplateColumns = '';
    let columns = getComputedStyle(quilt).gridTemplateColumns.split(' ').length;
    // A short view gets fewer, larger fields and fills the window.
    if (columns > 3 && shown.length <= 8) {
      columns = shown.length <= 4 ? shown.length : Math.ceil(shown.length / 2);
      quilt.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
    }
    const rows = Math.ceil(shown.length / columns);
    quilt.style.setProperty('--rows', String(rows));
    const width = quilt.clientWidth / columns;
    const reachX = Math.min(PAD, width * .09);
    const corner = (row, column) => [
      column === 0 || column === columns ? 0 : shift(row, column, 1) * reachX,
      row === 0 || row === rows ? 0 : shift(row, column, 2) * PAD * .62,
    ];
    // Spare cells go to the first project, and to the last one if there are many.
    // A project whose colour equals its left or upper neighbour waits for a later cell.
    const spare = rows * columns - shown.length;
    const first = Math.min(spare, 1);
    const colour = item => /field--(\w+)/.exec(item.firstElementChild.className)[1];
    const taken = [];
    let cell = 0;
    for (let i = 0; i < shown.length; i += 1) {
      const span = i === 0 ? 1 + first : i === shown.length - 1 ? rows * columns - cell : 1;
      const near = [cell % columns ? taken[cell - 1] : '', ...Array.from({ length: span }, (_, k) => taken[cell + k - columns])];
      const next = shown.findIndex((item, k) => k >= i && !near.includes(colour(item)) && !(cell >= (rows - 1) * columns && rows > 1 && colour(item) === 'ink'));
      if (i && next > i) shown.splice(i, 0, shown.splice(next, 1)[0]);
      const item = shown[i];
      const row = Math.floor(cell / columns);
      const column = cell % columns;
      for (let k = 0; k < span; k += 1) taken[cell + k] = colour(item);
      cell += span;
      item.style.gridColumn = span > 1 ? `span ${span}` : '';
      item.classList.toggle('is-wide', span > 1);
      const point = (r, c, bottom) => {
        const [x, y] = corner(r, c);
        const left = c === column + span ? `calc(100% - ${(PAD - x).toFixed(1)}px)` : `${(PAD + (c - column) * width + x).toFixed(1)}px`;
        return `${left} ${bottom ? `calc(100% - ${(PAD - y).toFixed(1)}px)` : `${(PAD + y).toFixed(1)}px`}`;
      };
      const steps = Array.from({ length: span + 1 }, (_, k) => column + k);
      const field = item.firstElementChild;
      field.style.clipPath = `polygon(${[...steps.map(c => point(row, c, false)), ...steps.reverse().map(c => point(row + 1, c, true))].join(', ')})`;
      field.style.paddingLeft = `${(PAD + 21 + Math.max(0, corner(row, column)[0], corner(row + 1, column)[0])).toFixed(1)}px`;
    }
    // Put the pages in the order they are seen, for the keyboard, but only when it changed.
    if ([...quilt.children].filter(item => !item.hidden).some((item, i) => item !== shown[i])) {
      const held = quilt.contains(document.activeElement) && document.activeElement;
      quilt.append(...shown);
      if (held) held.focus({ preventScroll: true });
    }
    quilt.classList.add('is-cut');
    quilt.classList.toggle('is-few', shown.length <= 8);
  }

  function show(view) {
    const known = views.some(link => link.dataset.view === view) ? view : 'all';
    let count = 0;
    for (const item of items) {
      item.hidden = known !== 'all' && !item.dataset.did.split(' ').includes(known);
      if (!item.hidden) count += 1;
    }
    for (const link of views) {
      if (link.dataset.view === known) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    if (status) status.textContent = `${count} projects`;
    cut();
  }

  // The fields slide to their new places like sheets of paper on a table.
  let latest = null;
  function recut(view) {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { show(view); return; }
    const root = document.documentElement;
    const name = on => items.forEach((item, i) => { item.firstElementChild.style.viewTransitionName = on ? `cut-${i}` : ''; });
    root.dataset.recut = '';
    name(true);
    const move = document.startViewTransition(() => show(view));
    latest = move;
    // A quick second press has already named the fields for its own move.
    move.finished.finally(() => { if (move === latest) { name(false); delete root.dataset.recut; } });
  }

  const fromHash = () => show(location.hash.slice(1) || 'all');
  for (const link of views) {
    link.addEventListener('click', event => {
      event.preventDefault();
      history.replaceState(null, '', link.dataset.view === 'all' ? location.pathname : `#${link.dataset.view}`);
      recut(link.dataset.view);
    });
  }
  // The skip link changes the address too, and must not undo the choice.
  addEventListener('hashchange', () => { if (location.hash !== '#main-content') fromHash(); });
  new ResizeObserver(cut).observe(quilt);
  fromHash();
})();
