(() => {
  let returnFromSearch;
  function searchShortcut(event) {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey) return;
    const shortcut = event.ctrlKey || event.metaKey ? event.key.toLowerCase() === 'k' : event.key === '/';
    if (!shortcut || event.target.isContentEditable ||
        event.target.closest('input, textarea, select, [role="textbox"], [role="combobox"]')) return;
    const trigger = document.querySelector('#search-button > .search');
    if (!trigger || document.readyState !== 'complete') return;
    const modals = document.querySelectorAll('dialog[open], [aria-modal="true"], [role="dialog"]');
    if ([...modals].some(modal => modal.getClientRects().length)) return;
    event.preventDefault();
    returnFromSearch = document.activeElement;
    trigger.click();
  }

  function prepareSearch(trigger) {
    const dialog = document.querySelector('#local-search .search-dialog');
    if (!dialog || !trigger) return;

    dialog.id = 'site-search-dialog';
    trigger.setAttribute('aria-controls', dialog.id);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-keyshortcuts', '/ Control+k Meta+k');
    trigger.title = /Mac/.test(navigator.platform) ? '搜索（/ 或 ⌘ K）' : '搜索（/ 或 Ctrl + K）';
    if (!trigger.querySelector('kbd')) {
      const hint = document.createElement('kbd');
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = '/';
      trigger.append(hint);
    }
    if (dialog.hasAttribute('data-focus-managed')) return;
    dialog.setAttribute('data-focus-managed', '');
    const title = dialog.querySelector('.search-dialog-title');
    const input = dialog.querySelector('.local-search-input input');
    const stats = dialog.querySelector('#local-search-stats');
    title.id = 'site-search-title';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', title.id);
    dialog.tabIndex = -1;
    input.setAttribute('aria-label', '搜索文字和作品');
    input.placeholder = '搜索文字与作品';
    input.autocomplete = 'off';
    input.enterKeyHint = 'search';
    const results = dialog.querySelector('#local-search-results');
    const field = input.parentElement;
    const close = dialog.querySelector('.search-close-button');
    stats.setAttribute('role', 'status');
    stats.setAttribute('aria-atomic', 'true');

    // Reuse Butterfly's input and close button so its events and focus handling survive.
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'search-clear';
    clear.setAttribute('aria-label', '清空搜索');
    close.textContent = '取消';
    field.append(clear, close);
    function setQuery(value) {
      tabbedAway = false;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus({preventScroll: true});
    }
    clear.addEventListener('click', () => setQuery(''));

    const guide = document.createElement('div');
    guide.className = 'search-guide';
    const suggestions = document.createElement('div');
    suggestions.className = 'search-suggestions';
    suggestions.innerHTML = '<span>试试</span>';
    for (const term of ['个人网站', '探险活宝', 'Python']) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = term;
      button.addEventListener('click', () => setQuery(term));
      suggestions.append(button);
    }
    const other = document.createElement('div');
    other.className = 'search-other';
    other.innerHTML = '<a href="/language/">全部文字</a><a href="/works/">全部作品</a>';
    const keys = document.createElement('span');
    keys.className = 'search-keys';
    keys.setAttribute('aria-hidden', 'true');
    keys.textContent = '↑ ↓ 选择　 ↵ 打开　 Esc 关闭';
    guide.append(suggestions, stats, other, keys);
    field.after(guide);

    let entries, loading;
    let pending = false, openFirst = false;
    const original = new WeakMap();
    function presentResults() {
      const list = results.querySelector('.search-result-list');
      if (!list || results.hidden || pending) return;
      const term = input.value.trim().toLowerCase();
      const words = term.split(/[-\s]+/).filter(Boolean);
      const matches = text => words.some(word => text?.toLowerCase().includes(word));
      for (const link of list.querySelectorAll('a')) {
        const heading = link.querySelector('.search-result-title');
        if (!heading) continue;
        const snippet = link.querySelector('.search-result');
        if (!original.has(link)) original.set(link, {title: heading.textContent, excerpt: snippet?.textContent});
        const { title, excerpt } = original.get(link);
        const info = entries?.[link.pathname];
        const work = info?.work ?? link.pathname.startsWith('/works/');
        const label = document.createElement('span');
        label.className = 'search-kind';
        label.textContent = info?.section?.replace(/\s*\/\s*/, ' · ') || (work ? '作品' : '文字');
        const suffix = '· ' + label.textContent.split(' · ').at(-1);
        const short = info?.title || (title.endsWith(suffix) ? title.slice(0, -suffix.length).trimEnd() : title);
        const summary = info?.summary || '';
        // Keep the matched exercise number or body fragment when the concise
        // editorial label alone doesn't explain why this result was returned.
        const detail = matches(short) || matches(label.textContent) || matches(summary) ? summary || excerpt
          : matches(title) ? title.split(/[-、]/).find(matches) || title : excerpt || summary;
        heading.title = title;
        heading.textContent = short;
        link.replaceChildren(heading, label);
        if (detail) {
          const line = document.createElement('span');
          line.className = 'search-result';
          line.textContent = detail.replace(/\s+/g, ' ').replace(/\.{3}$/, '…');
          link.append(line);
        }
        // One accent per row. Render user text with text nodes only.
        for (const node of [heading, label, link.querySelector('.search-result')]) {
          if (!node || !matches(node.textContent)) continue;
          const text = node.textContent;
          const word = words.find(w => text.toLowerCase().includes(w));
          const start = text.toLowerCase().indexOf(word);
          const mark = document.createElement('mark');
          mark.className = 'search-keyword';
          mark.textContent = text.slice(start, start + word.length);
          node.replaceChildren(text.slice(0, start), mark, text.slice(start + word.length));
          break;
        }
      }
      const exact = [...list.children].find(row => {
        const name = row.querySelector('.search-result-title')?.title.toLowerCase() || '';
        return name === term || name.includes('（' + term + '）');
      });
      if (exact && exact !== list.firstElementChild) list.prepend(exact);
    }

    function loadLabels() {
      if (loading) return;
      loading = fetch('/search-labels.json').then(response => response.json()).then(data => {
        entries = data;
        presentResults();
      }).catch(() => { loading = null; }); // Native titles and snippets work without labels.
    }

    function updateField() {
      const active = !!input.value.trim();
      const hits = !!results.querySelector('.local-search-hit-item');
      clear.hidden = !input.value;
      suggestions.hidden = active;
      stats.hidden = !active;
      other.hidden = !active || hits || pending;
      keys.hidden = !active || !hits || pending;
      results.hidden = !active || !hits;
    }

    // The theme debounces input. Never open a stale hit while it is waiting.
    input.addEventListener('input', () => {
      pending = !!input.value.trim();
      openFirst = false;
      results.inert = pending;
      dialog.classList.toggle('search-pending', pending);
      updateField();
    });
    new MutationObserver(() => {
      pending = false;
      results.inert = false;
      results.scrollTop = 0;
      dialog.classList.remove('search-pending');
      updateField();
      presentResults();
      if (openFirst && document.activeElement === input) results.querySelector('a[href]')?.click();
      openFirst = false;
    }).observe(stats, {childList: true});

    function sizePanel() {
      const view = window.visualViewport;
      const height = view?.height || innerHeight;
      dialog.classList.toggle('is-compact', height < 420);
      dialog.style.setProperty('--view-height', height + 'px');
      dialog.style.setProperty('--view-top', (view?.offsetTop || 0) + 'px');
    }

    // Butterfly changes display when opening and after its closing animation.
    let open = false;
    const openButton = () => document.querySelector('#search-button > .search');
    const observer = new MutationObserver(() => {
      const visible = dialog.style.display === 'block';
      if (visible === open) return;
      open = visible;
      if (open) {
        sizePanel();
        window.visualViewport?.addEventListener('resize', sizePanel);
        window.visualViewport?.addEventListener('scroll', sizePanel);
        updateField();
        loadLabels();
        (getComputedStyle(input).visibility === 'visible' ? input : dialog).focus({preventScroll: true});
      } else {
        openFirst = false;
        window.visualViewport?.removeEventListener('resize', sizePanel);
        window.visualViewport?.removeEventListener('scroll', sizePanel);
        const previous = returnFromSearch?.isConnected && returnFromSearch !== document.body;
        (previous ? returnFromSearch : openButton())?.focus({preventScroll: true});
        returnFromSearch = null;
      }
    });
    observer.observe(dialog, {attributes: true, attributeFilter: ['style']});

    window.addEventListener('search:loaded', () => {
      queueMicrotask(() => {
        if (open && document.activeElement === dialog) input.focus({preventScroll: true});
        // The reader can start typing while Butterfly downloads the index.
        if (input.value.trim()) {
          const requested = openFirst;
          input.dispatchEvent(new Event('input'));
          openFirst = requested;
        }
      });
    }, {once: true});

    // Butterfly focuses the input a second time after its opening animation.
    // Respect a reader who has already tabbed to a link or the close button.
    let tabbedAway = false;
    dialog.addEventListener('pointerdown', () => { tabbedAway = false; });
    input.addEventListener('focus', event => {
      if (tabbedAway && dialog.contains(event.relatedTarget)) {
        tabbedAway = false;
        event.relatedTarget.focus({preventScroll: true});
      }
    });
    dialog.addEventListener('keydown', event => {
      if (event.isComposing || event.keyCode === 229) {
        if (event.key === 'Escape') event.stopPropagation();
        return;
      }
      const plain = !event.altKey && !event.metaKey && !event.ctrlKey && !event.shiftKey;
      if (event.key === 'Escape') openFirst = false;
      if (plain && event.key === 'Enter' && event.target === input && input.value.trim()) {
        event.preventDefault();
        if (pending) openFirst = true;
        else results.querySelector('a[href]')?.click();
        return;
      }
      if (plain && !pending && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        const area = input.value.trim() ? results : suggestions;
        const links = [...area.querySelectorAll('a[href], button')];
        const current = links.indexOf(event.target);
        if (links.length && (current >= 0 || event.target === input)) {
          event.preventDefault();
          const next = current + (event.key === 'ArrowDown' ? 1 : -1);
          const target = links[next] || (current < 0 ? links.at(-1) : input);
          tabbedAway = target !== input;
          target.focus();
        }
      }
      if (event.key !== 'Tab') return;
      tabbedAway = event.target === input;
      const controls = [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href]')]
        .filter(node => !node.closest('[inert]') && node.getClientRects().length && getComputedStyle(node).visibility === 'visible');
      if (!controls.length) return;
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  function showLinkedRevisions() {
    if (location.hash !== '#revision-history') return;
    const list = document.getElementById('revision-history');
    const history = list?.closest('details.content-history--article');
    if (history && !history.open) {
      history.open = true;
      list.scrollIntoView();
    }
  }

  let readingObserver;
  function prepareReadingControls() {
    readingObserver?.disconnect();
    const controls = document.getElementById('rightside');
    const title = document.querySelector('#post-info .post-title, .resume-sheet h1');
    controls?.classList.remove('reading-deep');
    if (title && controls && 'IntersectionObserver' in window) {
      readingObserver = new IntersectionObserver(([entry]) => {
        controls.classList.toggle('reading-deep', !entry.isIntersecting && entry.boundingClientRect.bottom < 0);
      }, {rootMargin: '520px 0px 0px'});
      readingObserver.observe(title);
    }
    const footer = document.getElementById('footer-readmode');
    const readMode = document.getElementById('readmode');
    if (footer && readMode && footer.hidden) {
      footer.hidden = false;
      const enterReading = event => {
        const trigger = event.currentTarget;
        readMode.click();
        const exit = document.querySelector('.exit-readmode');
        if (exit) {
          exit.setAttribute('aria-label', '退出阅读模式');
          exit.addEventListener('click', () => trigger.focus({preventScroll: true}), {once: true});
          exit.focus({preventScroll: true});
        }
      };
      footer.onclick = enterReading;
      const meta = document.querySelector('#post-meta .meta-firstline');
      if (meta && !meta.querySelector('.enter-reading')) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'enter-reading';
        button.textContent = footer.textContent;
        button.onclick = enterReading;
        meta.append(button);
      }
    }
  }

  function prepareArticleLink() {
    const link = document.querySelector('#post .post-copyright__type .post-copyright-info a[href]');
    if (!link || !navigator.clipboard?.writeText || link.parentElement.querySelector('.copy-permalink')) return;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'copy-permalink';
    copy.textContent = '复制链接';
    copy.setAttribute('aria-live', 'polite');
    link.title = link.href;
    let reset;
    copy.addEventListener('click', async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(link.href);
        copy.textContent = '已复制';
        reset = setTimeout(() => { copy.textContent = '复制链接'; }, 2000);
      } catch {
        // Unclip the original URL so readers can copy it manually.
        copy.replaceWith('（请手动复制）');
        const selection = window.getSelection();
        selection?.selectAllChildren(link);
      }
    });
    link.after(copy);
  }

  function prepareSocialLinks() {
    const agent = navigator.userAgent;
    const android = /Android/i.test(agent);
    const ios = /iPhone|iPad|iPod/i.test(agent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!android && !ios) return;
    const chrome = android && /Chrome\//.test(agent) && !/; wv\)|MicroMessenger/i.test(agent);
    // Douyin's share page uses a path on iOS and a query parameter on Android.
    const douyinId = 'MS4wLjABAAAA2erL78UsNXz4mf0QD93vIyJ_kEvNQWdEpJCr6iw8GXn9kUT5gdu7OpX9fvql8dzR';
    const profiles = {
      douyin: {
        name: '抖音', scheme: 'snssdk1128', androidPackage: 'com.ss.android.ugc.aweme',
        path: (android ? 'user/profile' : 'user/profile/' + douyinId) + '?sec_uid=' + douyinId,
        web: 'https://www.douyin.com/user/' + douyinId
      },
      xiaohongshu: {
        name: '小红书', scheme: 'xhsdiscover', androidPackage: 'com.xingin.xhs',
        path: 'user/60d3fdf7000000002002d00f'
      }
    };

    for (const link of document.querySelectorAll('a[data-app-profile]')) {
      const profile = profiles[link.dataset.appProfile];
      if (!profile || link.parentElement.classList.contains('mobile-profile-pair')) continue;
      link.target = '_self';
      const web = document.createElement('a');
      web.href = profile.web || link.href;
      web.className = 'profile-web-alternative';
      web.textContent = '网页版';
      web.setAttribute('aria-label', '用浏览器查看' + profile.name + '主页');
      const pair = document.createElement('span');
      pair.className = 'mobile-profile-pair';
      link.replaceWith(pair);
      pair.append(link, web);
      link.href = chrome
        ? 'intent://' + profile.path + '#Intent;scheme=' + profile.scheme + ';package=' + profile.androidPackage
          + ';S.browser_fallback_url=' + encodeURIComponent(web.href) + ';end'
        : profile.scheme + '://' + profile.path;
      link.setAttribute('aria-label', '用' + profile.name + ' App 打开主页');
    }
  }

  function prepareNavigation() {
    const nav = document.getElementById('nav');
    if (!nav) return;
    nav.setAttribute('aria-label', '主导航');
    const revisionLink = document.querySelector('#post #article-container > .history-meta');
    const postMeta = document.querySelector('#post-info #post-meta');
    if (revisionLink && postMeta) {
      postMeta.append(revisionLink);
      const history = document.querySelector('details.content-history--article');
      revisionLink.querySelector('a').addEventListener('click', event => {
        if (history && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) history.open = true;
      });
    }
    showLinkedRevisions();
    prepareReadingControls();
    prepareArticleLink();
    prepareSocialLinks();
    const mode = document.getElementById('footer-mode');
    const themeToggle = document.getElementById('darkmode');
    if (mode && themeToggle && mode.hidden) {
      mode.hidden = false;
      const updateLabel = () => {
        mode.textContent = document.documentElement.dataset.theme === 'dark' ? '日间模式' : '夜间模式';
      };
      updateLabel();
      mode.addEventListener('click', () => themeToggle.click());
      themeToggle.addEventListener('click', () => requestAnimationFrame(updateLabel));
    }
    const path = location.pathname.replace(/index\.html$/, '');
    for (const link of nav.querySelectorAll('a[href]')) {
      if (link.pathname === path) link.setAttribute('aria-current', 'page');
      else if (link.pathname === '/language/' && /^\/(?:language|tags|categories|archives|posts|manuscripts)\//.test(path)) link.setAttribute('aria-current', 'location');
      else if (link.pathname === '/works/' && path.startsWith('/works/')) link.setAttribute('aria-current', 'location');
      else if (link.pathname === '/about/' && ['/resume/', '/guestbook/'].includes(path)) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    prepareSearch(nav.querySelector('#search-button > .search'));
    for (const [selector, name] of [['#search-button > .search', '搜索'], ['#local-search .search-close-button', '关闭搜索']]) {
      const control = document.querySelector(selector);
      if (!control || control.hasAttribute('data-keyboard')) continue;
      control.setAttribute('aria-label', name);
      if (!control.matches('button, a[href]')) {
        control.setAttribute('role', 'button');
        control.tabIndex = 0;
        control.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            control.click();
          }
        });
      }
      control.setAttribute('data-keyboard', '');
    }
  }
  window.addEventListener('hashchange', showLinkedRevisions);
  document.addEventListener('keydown', searchShortcut);
  document.addEventListener('DOMContentLoaded', prepareNavigation);
  window.addEventListener('load', () => {
    if (location.hash === '#search') {
      // Let the theme finish attaching its click listener first.
      requestAnimationFrame(() => document.querySelector('#search-button > .search')?.click());
    }
  });
  document.addEventListener('pjax:complete', prepareNavigation);
})();
