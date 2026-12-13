(() => {
  const order = document.querySelector('#book-order');
  if (!order) return;
  const volume = order.closest('.library-body');
  order.hidden = false;
  let oldestFirst = false;
  order.addEventListener('click', () => {
    oldestFirst = !oldestFirst;
    for (const chapter of [...volume.querySelectorAll('.editorial-year')].reverse()) {
      const list = chapter.querySelector('ul');
      list.append(...[...list.children].reverse());
      volume.append(chapter);
    }
    order.textContent = oldestFirst ? '从最近读起 ↓' : '从最早读起 ↑';
    volume.querySelector('.library-order span').textContent = (oldestFirst ? '从早到晚' : '从晚到早') + ' · ' + volume.querySelectorAll('li').length + ' 篇';
  });
})();
