/* The move between pages. The clicked field is named before the browser takes
   its picture, and its outline travels along so the next page can unfold from
   it. Browsers without cross-document view transitions never fire these events
   and simply follow the link. */
(() => {
  'use strict';
  const KEY = 'paper-from';
  const path = url => new URL(url, location.href).pathname.replace(/^\/(?:index\.html)?$/, '/');

  function linkTo(url) {
    const target = path(url);
    const links = [...document.querySelectorAll('.tile a, .patch, .next')].filter(a => a.href && path(a.href) === target);
    const link = links.find(a => a.matches(':hover, :focus')) || links[0];
    return link ? link.closest('.tile') || link : null;
  }

  // A page may hold each name once, so its own poster gives the names away.
  function name(link, on = true) {
    for (const own of document.querySelectorAll('.hero, .hero .figure')) own.style.viewTransitionName = on ? 'none' : '';
    link.style.viewTransitionName = on ? 'field' : '';
    const figure = link.querySelector('.figure');
    if (figure) figure.style.viewTransitionName = on ? 'figure' : '';
  }

  // The four corners of a field, in percent of itself or of the whole window.
  function outline(link, page = false) {
    const box = link.getBoundingClientRect();
    const shape = /polygon\(((?:[^()]|\([^()]*\))*)\)/.exec(getComputedStyle(link).clipPath);
    // A value is 12px, 8% or calc(100% - 26px): add up its parts.
    const part = (value, size) => [...value.matchAll(/([+-]?)\s*([\d.]+)(px|%)/g)]
      .reduce((sum, [, sign, number, unit]) => sum + (sign === '-' ? -1 : 1) * number * (unit === '%' ? size / 100 : 1), 0);
    if (!shape || link.matches('.next')) return 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';
    const spot = (x, y) => (page ? [(box.left + x) / innerWidth * 100, (box.top + y) / innerHeight * 100] : [x / box.width * 100, y / box.height * 100]);
    const points = shape[1].split(',').map(pair => pair.match(/calc\([^)]*\)|\S+/g))
      .filter(pair => pair.length === 2)
      .map(([x, y]) => spot(part(x, box.width), part(y, box.height)));
    // Four corners are enough and keep the shape able to change into a page.
    const corner = (sx, sy) => points.reduce((best, p) => (sx * p[0] + sy * p[1] > sx * best[0] + sy * best[1] ? p : best));
    return `polygon(${[corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)].map(p => `${p[0].toFixed(1)}% ${p[1].toFixed(1)}%`).join(', ')})`;
  }

  addEventListener('pageswap', event => {
    if (!event.viewTransition || !event.activation?.entry?.url) return;
    const link = linkTo(event.activation.entry.url);
    if (!link) return;
    try { sessionStorage.setItem(KEY, outline(link, link.matches('.tile--all'))); } catch { /* storage is optional */ }
    name(link);
    event.viewTransition.finished.finally(() => name(link, false));
  });

  addEventListener('pagereveal', event => {
    let from = '';
    try { from = sessionStorage.getItem(KEY) || ''; sessionStorage.removeItem(KEY); } catch { /* storage is optional */ }
    if (!event.viewTransition) return;
    if (from) {
      const root = document.documentElement;
      root.style.setProperty('--from', from);
      root.dataset.unfold = document.querySelector('.hero') ? 'field' : 'page';
      event.viewTransition.finished.finally(() => { delete root.dataset.unfold; });
      return;
    }
    // Going back: fold the page into the field it came from.
    const previous = globalThis.navigation?.activation?.from?.url;
    const link = previous && new URL(previous).origin === location.origin ? linkTo(previous) : null;
    if (!link) return;
    name(link);
    document.documentElement.style.setProperty('--from', outline(link));
    document.documentElement.dataset.fold = '';
    event.viewTransition.finished.finally(() => {
      name(link, false);
      delete document.documentElement.dataset.fold;
    });
  });

  // Without a mouse nothing can be hovered, so every figure moves once when it is met.
  if ('IntersectionObserver' in window && matchMedia('(hover: none) and (prefers-reduced-motion: no-preference)').matches) {
    const meet = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) if (isIntersecting) { target.classList.add('is-met'); meet.unobserve(target); }
    }, { threshold: .6, rootMargin: '0px 0px -15% 0px' });
    document.querySelectorAll('.figure').forEach(figure => meet.observe(figure));
  }
})();
