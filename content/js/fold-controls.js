// An optional shortcut to either end of the existing folding control.
const still = matchMedia('(prefers-reduced-motion: reduce)');
for (const fold of document.querySelectorAll('mountain-fold')) {
  const slider = fold.querySelector('input[type="range"]');
  const label = slider?.closest('label');
  if (!label || !label.querySelector('span')) continue;

  const tools = document.createElement('div');
  tools.className = 'fold-controls';
  label.before(tools);
  tools.append(label);
  let frame;
  const stop = () => cancelAnimationFrame(frame);
  slider.addEventListener('pointerdown', stop);
  slider.addEventListener('keydown', stop);

  function move(to) {
    stop();
    const from = slider.valueAsNumber;
    const start = performance.now();
    const update = now => {
      const t = still.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 560));
      slider.valueAsNumber = from + (to - from) * (1 - (1 - t) ** 3);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      if (t < 1) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
  }

  function endpoint(name, value) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.setAttribute('aria-label', name + '山景');
    button.addEventListener('click', () => move(value));
    return button;
  }
  tools.prepend(endpoint('展开', Number(slider.min)));
  tools.append(endpoint('收拢', Number(slider.max)));
}
