(() => {
  const order = document.querySelector('#book-order');
  if (!order) return;
  const volume = order.closest('.library-body');
  order.hidden = false;
  let oldestFirst = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let settling = [];
  order.addEventListener('click', () => {
    settling.forEach(animation => animation.cancel());
    settling = [];
    const rows = reduce.matches || !volume.animate ? [] : [...volume.querySelectorAll('.editorial-year :is(h2, li)')];
    const positions = rows.map(row => row.getBoundingClientRect().top);
    oldestFirst = !oldestFirst;
    for (const chapter of [...volume.querySelectorAll('.editorial-year')].reverse()) {
      const list = chapter.querySelector('ul');
      list.append(...[...list.children].reverse());
      volume.append(chapter);
    }
    order.textContent = oldestFirst ? '从最近读起 ↓' : '从最早读起 ↑';
    volume.querySelector('.library-order span').textContent = (oldestFirst ? '从早到晚' : '从晚到早') + ' · ' + volume.querySelectorAll('li').length + ' 篇';
    // Near neighbours slide into place. Distant entries come in at the edge
    // of their own line so a long catalogue never sweeps past the reader.
    rows.forEach((row, index) => {
      const box = row.getBoundingClientRect();
      const delta = positions[index] - box.top;
      if (!delta || box.bottom <= 0 || box.top >= innerHeight) return;
      const y = Math.max(-24, Math.min(24, delta));
      settling.push(row.animate([
        { opacity: .15, transform: 'translateY(' + y + 'px)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 275, delay: Math.max(0, box.top / innerHeight) * 70,
        fill: 'backwards', easing: 'cubic-bezier(.2,.74,.18,1)' }));
    });
  });
})();
