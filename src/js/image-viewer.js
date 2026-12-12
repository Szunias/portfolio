/* Original-image links work without JavaScript; the dialog adds an in-page preview.
   Links inside one [data-image-group] (the HUSHABYE house gallery) also get
   Previous and Next buttons and the left/right arrow keys, wrapping at the ends. */
(function () {
  'use strict';
  var links = document.querySelectorAll('[data-image-zoom]');
  if (!links.length || !window.HTMLDialogElement) return;

  var dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return;
  dialog.className = 'image-viewer';
  dialog.setAttribute('aria-label', 'Image preview');
  dialog.setAttribute('aria-describedby', 'image-viewer-caption');
  dialog.innerHTML = '<div class="image-viewer__toolbar">' +
    '<button type="button" data-zoom-toggle>Zoom in</button>' +
    '<a data-original target="_blank" rel="noopener noreferrer" aria-label="Open original image in a new tab">Open original</a>' +
    '<button type="button" data-step="-1" aria-label="Previous image" hidden><span aria-hidden="true">&larr;</span><span class="image-viewer__step-label">Previous</span></button>' +
    '<button type="button" data-step="1" aria-label="Next image" hidden><span class="image-viewer__step-label">Next</span><span aria-hidden="true">&rarr;</span></button>' +
    '<button type="button" data-close aria-label="Close image preview" autofocus><span class="image-viewer__close-label">Close</span><span aria-hidden="true">&times;</span></button>' +
    '</div><div class="image-viewer__surface" tabindex="0" role="region" aria-label="Image detail"></div>' +
    '<p class="image-viewer__caption" id="image-viewer-caption"></p>';
  document.body.appendChild(dialog);

  var image = document.createElement('img');
  image.className = 'image-viewer__image';
  var caption = dialog.querySelector('.image-viewer__caption');
  var surface = dialog.querySelector('.image-viewer__surface');
  var original = dialog.querySelector('[data-original]');
  original.href = links[0].href;
  var zoom = dialog.querySelector('[data-zoom-toggle]');
  var close = dialog.querySelector('[data-close]');
  var steps = [].slice.call(dialog.querySelectorAll('[data-step]'));
  var trigger;
  var current;
  var group = [];

  function setZoom(active) {
    dialog.classList.toggle('is-zoomed', active);
    zoom.textContent = active ? 'Fit to screen' : 'Zoom in';
    surface.scrollTop = 0;
    surface.scrollLeft = 0;
  }

  function show(link) {
    current = link;
    var thumbnail = link.querySelector('img');
    // A link with no thumbnail (plain "Capture" text) names its own image
    // via data-caption; falling back to the link text keeps it captioned
    // even when a page forgets the attribute.
    var text = thumbnail ? thumbnail.alt : (link.getAttribute('data-caption') || link.textContent.trim());
    image.alt = text;
    image.src = link.href;
    // Keep the unused dialog free of an image with no source.
    if (!image.parentNode) surface.appendChild(image);
    caption.textContent = text;
    original.href = link.href;
    setZoom(false);
  }

  function step(by) {
    if (group.length < 2) return;
    var i = group.indexOf(current);
    show(group[(i + by + group.length) % group.length]);
  }

  links.forEach(function (link) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', function (event) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      var set = link.closest && link.closest('[data-image-group]');
      group = set ? [].slice.call(set.querySelectorAll('[data-image-zoom]')) : [link];
      steps.forEach(function (button) { button.hidden = group.length < 2; });
      show(link);
      dialog.showModal();
      document.documentElement.classList.add('image-viewer-open');
      close.focus({ preventScroll: true });
    });
  });

  steps.forEach(function (button) {
    button.addEventListener('click', function () { step(Number(button.getAttribute('data-step'))); });
  });
  // The arrow keys page through a group; while zoomed they pan the image instead.
  dialog.addEventListener('keydown', function (event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (group.length < 2 || dialog.classList.contains('is-zoomed')) return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  });

  // A sideways swipe pages through a group; while zoomed the surface pans instead.
  var swipeStart = null;
  surface.addEventListener('touchstart', function (event) {
    swipeStart = event.touches.length === 1 && !dialog.classList.contains('is-zoomed')
      ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, { passive: true });
  surface.addEventListener('touchend', function (event) {
    if (!swipeStart || group.length < 2) return;
    var dx = event.changedTouches[0].clientX - swipeStart.x;
    var dy = event.changedTouches[0].clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  surface.addEventListener('touchcancel', function () { swipeStart = null; }, { passive: true });

  zoom.addEventListener('click', function () { setZoom(!dialog.classList.contains('is-zoomed')); });
  close.addEventListener('click', function () { dialog.close(); });
  // Close only when both ends of a click are on the backdrop, not after a pan.
  var backdropDown = false;
  function onBackdrop(event) {
    if (event.target !== dialog) return false;
    var box = dialog.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom;
  }
  dialog.addEventListener('pointerdown', function (event) { backdropDown = onBackdrop(event); });
  dialog.addEventListener('pointercancel', function () { backdropDown = false; });
  dialog.addEventListener('click', function (event) {
    if (backdropDown && onBackdrop(event)) dialog.close();
    backdropDown = false;
  });
  dialog.addEventListener('close', function () {
    backdropDown = false;
    document.documentElement.classList.remove('image-viewer-open');
    if (trigger) trigger.focus();
  });
})();
