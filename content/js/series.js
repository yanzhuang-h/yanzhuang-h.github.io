(() => {
  const viewer = document.getElementById('covers');
  if (!viewer || typeof viewer.showModal !== 'function') return;

  const image = viewer.querySelector('img');
  const buttons = viewer.querySelectorAll('[data-side]');
  const title = document.getElementById('cover-title');
  let opener;

  function show(side) {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.side === side));
    image.alt = opener.closest('figure').querySelector('img').alt;
    image.src = side === 'wide' ? opener.dataset.wide : opener.href;
  }

  for (const link of document.querySelectorAll('.cover-open')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      title.textContent = link.parentElement.querySelector('em').textContent;
      show('portrait');
      viewer.showModal();
    });
  }
  for (const button of buttons) button.addEventListener('click', () => show(button.dataset.side));
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const side = event.key === 'ArrowLeft' ? 'wide' : 'portrait';
    show(side);
    viewer.querySelector('[data-side="' + side + '"]').focus();
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target.closest('[data-close]')) viewer.close();
  });
  viewer.addEventListener('close', () => opener.focus({ preventScroll: true }));
})();
