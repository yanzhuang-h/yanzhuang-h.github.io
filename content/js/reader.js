(() => {
  const { short, series } = document.currentScript.dataset;
  const el = (tag, className, label) => {
    const node = document.createElement(tag);
    node.className = className;
    if (label) node.textContent = label;
    return node;
  };
  const link = (url, label) => {
    const anchor = el('a', '', label);
    anchor.href = url;
    return anchor;
  };

  function sectionLinks(headings, title) {
    const nav = el('nav', 'reader-index');
    nav.setAttribute('aria-label', title);
    const links = headings.map((h, i) => {
      const a = link('#' + encodeURIComponent(h.id), h.textContent.trim());
      const n = el('span', '', String(i + 1).padStart(2, '0'));
      n.setAttribute('aria-hidden', 'true');
      a.prepend(n);
      nav.append(a);
      return a;
    });
    let current = -1;
    let pending = false;
    const mark = () => {
      pending = false;
      const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      const i = bottom ? links.length - 1 : Math.max(0, headings.findLastIndex(h => h.getBoundingClientRect().top < innerHeight * .29));
      if (i === current) return;
      links[current]?.removeAttribute('aria-current');
      links[i]?.setAttribute('aria-current', 'location');
      current = i;
    };
    const schedule = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(mark);
    };
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    window.addEventListener('load', schedule);
    mark();
    return nav;
  }

  const profile = document.querySelector('.resume-aside');
  if (profile) {
    const sections = [...document.querySelectorAll('.resume-sheet h2[id]')];
    const nav = sectionLinks(sections, '简历目录');
    nav.classList.add('resume-index');
    profile.append(nav);
    return;
  }
  const post = document.querySelector('#post');
  const content = document.getElementById('article-container');
  const info = document.getElementById('post-info');
  if (post && content && info) {
    const title = info.querySelector('.post-title');
    const original = title.textContent.trim();
    const path = el('div', 'article-path');
    path.append(link('/language/', '← 文字'));
    if (series) path.append(el('span', '', series));
    const hand = content.querySelector('.paper-slip');
    if (hand) path.append(link('#manuscript', '文末有手稿 ↓'));
    info.prepend(path);
    if (short && original !== short) {
      title.textContent = short;
      const raw = el('details', 'full-title');
      raw.append(el('summary', '', '原题'), el('p', '', original));
      title.after(raw);
      const leading = content.querySelector(':scope > :is(h1,h2)');
      const normal = text => text.replace(/[\s|｜:：、.]/g, '');
      if (leading && (normal(leading.textContent) === normal(original)
        || normal(leading.textContent) === normal(short)
        || (series?.startsWith('算法训练营') && leading.textContent.includes('代码随想录算法训练营')))) {
        // Keep inbound links pointing at the old heading.
        const anchor = el('span', 'legacy-heading');
        anchor.id = leading.id;
        leading.replaceWith(anchor);
      }
    }
    const entries = [...content.querySelectorAll(':scope > :is(h1,h2,h3)[id]')];
    let headings = [];
    for (const tag of ['H1', 'H2', 'H3']) {
      const level = entries.filter(h => h.tagName === tag && h.textContent.trim().length < 65);
      if (level.length >= 2) { headings = level; break; }
    }
    if (headings.length > 1) {
      const details = el('details', 'chapter-list');
      const nav = sectionLinks(headings, '本篇目录');
      details.append(el('summary', '', '本篇目录'), nav);
      const wide = window.matchMedia('(min-width: 1060px)');
      const position = () => {
        if (wide.matches) post.before(details);
        else info.after(details);
        details.open = wide.matches;
      };
      position();
      wide.addEventListener('change', position);
      nav.addEventListener('click', event => {
        if (!wide.matches && event.target.closest('a') && !event.ctrlKey && !event.metaKey) details.open = false;
      });
    }
  }
  if (!post && !document.querySelector('.type-manuscript')) return;
  const line = el('div', 'reading-position');
  line.setAttribute('aria-hidden','true');
  document.body.append(line);
  let frame;
  function report() {
    frame = 0;
    const bottom = content.getBoundingClientRect().bottom + scrollY - innerHeight;
    const progress = bottom > 0 ? Math.min(1, Math.max(0, scrollY / bottom)) : 0;
    line.style.transform = 'scaleX(' + progress + ')';
  }
  const queue = () => { if (!frame) frame = requestAnimationFrame(report); };
  window.addEventListener('scroll', queue, {passive: true});
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  report();
})();
