/* Keep the native players usable without JavaScript. A queued play event can
   arrive after the visitor has already switched to a different sample. */
(function () {
  const samples = document.querySelectorAll('main audio');
  samples.forEach(sample => sample.addEventListener('play', () => {
    if (sample.paused) return;
    samples.forEach(other => {
      if (other !== sample && !other.paused) other.pause();
    });
  }));
})();
