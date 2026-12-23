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
    shown.forEach((item, index) => {
      const row = Math.floor(index / columns);
      const column = index % columns;
      // The last field stretches over whatever is left of its row.
      const last = index === shown.length - 1;
      const span = last ? columns - column : 1;
      item.style.gridColumn = span > 1 ? `span ${span}` : '';
      const field = item.firstElementChild;
      const right = column + span;
      const [ax, ay] = corner(row, column);
      const [bx, by] = corner(row, right);
      const [cx, cy] = corner(row + 1, right);
      const [dx, dy] = corner(row + 1, column);
      const near = (n, a) => `${(n + a).toFixed(1)}px`;
      const far = (n, a) => `calc(100% - ${(n - a).toFixed(1)}px)`;
      field.style.clipPath = `polygon(${near(PAD, ax)} ${near(PAD, ay)}, ${far(PAD, bx)} ${near(PAD, by)}, ${far(PAD, cx)} ${far(PAD, cy)}, ${near(PAD, dx)} ${far(PAD, dy)})`;
    });
    quilt.classList.add('is-cut');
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

  const fromHash = () => show(location.hash.slice(1) || 'all');
  for (const link of views) {
    link.addEventListener('click', event => {
      event.preventDefault();
      history.replaceState(null, '', link.dataset.view === 'all' ? location.pathname : `#${link.dataset.view}`);
      show(link.dataset.view);
    });
  }
  addEventListener('hashchange', fromHash);
  new ResizeObserver(cut).observe(quilt);
  fromHash();
})();
