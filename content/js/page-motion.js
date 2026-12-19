// Native document navigation keeps scroll restoration, in-page links and the back button intact.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const find = selector => document.querySelector(selector);
  const home = '/';

  // Set the section before the browser captures this page, including when
  // pagereveal precedes DOMContentLoaded on a cold load.
  function markSection() {
    const nav = find('#nav');
    if (!nav) return;
    const path = location.pathname.replace(/index\.html$/, '');
    for (const link of nav.querySelectorAll('a[href]')) {
      if (link.pathname === path) link.setAttribute('aria-current', 'page');
      else if (link.pathname === '/language/' && /^\/(?:language|tags|categories|archives|posts|manuscripts)\//.test(path)) link.setAttribute('aria-current', 'location');
      else if (link.pathname === '/works/' && path.startsWith('/works/')) link.setAttribute('aria-current', 'location');
      else if (link.pathname === '/about/' && ['/resume/', '/guestbook/'].includes(path)) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    nav.querySelector('.nav-rule')?.remove();
    const current = nav.querySelector('.menus_item a[aria-current]');
    if (!current) return;
    const rule = document.createElement('span');
    rule.className = 'nav-rule';
    rule.setAttribute('aria-hidden', 'true');
    current.append(rule);
  }
  markSection();
  document.addEventListener('pjax:complete', markSection);

  // Identify the same object from either end of a journey. Use the actual
  // fragment on the works page, where several projects share one document.
  function subject(here, there) {
    const from = here.pathname, to = there.pathname;
    const onHome = from === home;
    const other = onHome ? there : here;
    if ((onHome || to === home) && other.pathname === '/guestbook/' && other.hash === '#guestbook-letters') {
      const stamp = find('#postcard-writing > :not([hidden]) .postage');
      return ['letter', onHome ? find('.editorial-landscape img') : stamp];
    }

    const inLibrary = path => path.startsWith('/language/');
    if (inLibrary(from) && inLibrary(to)) {
      return ['bookmark', find('.library-spine .bookmark')];
    }
    const isPost = path => path.startsWith('/posts/');
    if (isPost(from) !== isPost(to)) {
      const post = isPost(from) ? here : there;
      const shelf = isPost(from) ? to : from;
      if (post.hash || !(shelf === home || inLibrary(shelf))) return;
      if (isPost(from)) return ['headline', find('#post-info .post-title')];
      const anchors = document.querySelectorAll('.editorial-entry h3 a, .editorial-titles a');
      const link = [...anchors].find(a => a.pathname === post.pathname && !a.hash);
      if (link) return ['headline', link.querySelector('span') || link];
    }

    const index = '/works/';
    const detail = path => /^\/works\/([a-z0-9-]+)\/$/.exec(path)?.[1];
    const id = detail(from) || detail(to) || (other.pathname === index && other.hash.slice(1));
    if (!id || !(from === index || to === index || onHome || to === home)) return;
    if (onHome) {
      const print = find('.print:not([hidden])');
      if (print && print.pathname + print.hash === there.pathname + there.hash) {
        return ['plate', print.querySelector('.illustration img')];
      }
    } else if (from === index || detail(from)) {
      return ['plate', document.getElementById(id)?.querySelector('.folio-plate img') ||
        (id === 'at' && find('.screen img'))];
    }
  }

  function stage(event) {
    const transition = event.viewTransition;
    if (!transition) return;
    if (reduce.matches || root.classList.contains('search-locked')) {
      transition.skipTransition();
      return;
    }
    const leaving = event.type === 'pageswap';
    const trip = leaving ? event.activation : window.navigation?.activation;
    const end = leaving ? trip?.entry : trip?.from;
    if (!end?.url) return;
    const here = new URL(location.href);
    const there = new URL(end.url);
    if (there.origin !== here.origin) return;
    // On the first paint the browser may not have reached the fragment yet.
    // Position these two targets before measuring, never on a history traversal.
    if (!leaving && trip.navigationType !== 'traverse' && !scrollY && here.hash &&
        (here.pathname === '/works/' || here.hash === '#guestbook-letters')) {
      document.getElementById(here.hash.slice(1))?.scrollIntoView({behavior: 'instant', block: 'start'});
    }
    const match = subject(here, there);
    if (!match?.[1]) return;
    const [name, element] = match;
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height || box.top >= innerHeight || box.bottom <= 0) return;

    // Give only the participating element a name, including on BFCache restore.
    element.dataset.passage = name;
    if (!leaving) root.dataset.arrival = name === 'letter' && here.pathname === home ? 'lake' : name;
    const clear = () => {
      delete element.dataset.passage;
      delete root.dataset.arrival;
    };
    transition.finished.then(clear, clear);
  }

  addEventListener('pageswap', stage);
  addEventListener('pagereveal', stage);
})();
