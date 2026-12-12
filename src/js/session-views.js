(function () {
  'use strict';
  const selector = document.querySelector('.steel-selector');
  if (!selector) return;
  const takes = Array.from(document.querySelectorAll('.steel-take'));
  const buttons = takes.map((take, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = take.querySelector('h3').textContent;
    button.setAttribute('aria-controls', take.id);
    button.addEventListener('click', () => show(index));
    selector.appendChild(button);
    return button;
  });
  function show(index) {
    takes.forEach((take, i) => {
      take.hidden = i !== index;
      buttons[i].setAttribute('aria-pressed', String(i === index));
    });
  }
  show(1);
  selector.hidden = false;
})();
