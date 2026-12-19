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
    input.placeholder = '想找什么';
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

    const root = document.documentElement;
    const drawer = document.createElement('div');
    drawer.className = 'search-drawer';
    const preview = document.createElement('a');
    preview.className = 'search-peek';
    preview.tabIndex = -1;
    preview.hidden = true;
    dialog.append(drawer, preview);
    const type = document.createElement('div');
    type.className = 'search-word';
    const measure = document.createElement('span');
    measure.setAttribute('aria-hidden', 'true');
    type.append(input, measure);
    field.prepend(type);
    const guide = document.createElement('div');
    guide.className = 'search-guide';
    const counts = document.createElement('span');
    counts.textContent = '正在载入目录…';
    const other = document.createElement('div');
    other.className = 'search-other';
    other.innerHTML = '<a href="/language/">全部文字</a><a href="/works/">全部作品</a>';
    guide.append(counts, stats, other);

    const rail = document.createElement('div');
    rail.className = 'search-rail';
    const marker = document.createElement('div');
    marker.className = 'search-marker';
    marker.setAttribute('aria-hidden', 'true');
    const shelf = document.createElement('ol');
    shelf.className = 'search-result-list';
    shelf.setAttribute('aria-label', '全部文字与作品');
    rail.append(marker, shelf, results);
    drawer.append(field, guide, rail);

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = matchMedia('(max-width: 780px)');
    let open = false, closing = false, pending = false, openFirst = false;
    let selected, peekTimer, entries, loading;
    const original = new WeakMap();
    const area = () => input.value.trim() ? results : shelf;
    const links = () => [...area().querySelectorAll('a[href]')];

    function alignMarker() {
      if (!selected?.isConnected || !open) return;
      marker.style.height = selected.offsetHeight + 'px';
      marker.style.transform = 'translate3d(0,' + selected.offsetTop + 'px,0)';
    }

    // Keep the original page in place behind this one, changing only the text.
    function showPreview(link) {
      if (selected !== link || !open || closing || narrow.matches) return;
      const copy = document.createElement('div');
      copy.className = 'peek-copy';
      const section = link.querySelector('.search-kind').textContent;
      const name = link.querySelector('.search-result-title').textContent;
      const summary = link.querySelector('.search-result')?.textContent;
      copy.innerHTML = '<span></span><strong></strong><p></p>';
      copy.querySelector('span').textContent = section;
      copy.querySelector('strong').textContent = name;
      copy.querySelector('p').textContent = summary || '';
      const old = preview.lastElementChild;
      if (old && preview.href === link.href && old.textContent === copy.textContent && !preview.hidden) return;
      const backwards = old && Number(preview.dataset.index) > link.parentElement.value;
      const offset = backwards ? -10 : 10;
      preview.dataset.index = link.parentElement.value;
      preview.href = link.href;
      preview.hidden = false;
      preview.replaceChildren(copy);
      if (reduced.matches || !old) return;
      // Only retain the previous line-up while it fades. No queue on rapid changes.
      old.setAttribute('aria-hidden', 'true');
      preview.prepend(old);
      old.animate([{opacity: .8}, {opacity: 0, transform: 'translateY(' + -offset + 'px)'}],
        {duration: 115, fill: 'forwards'}).onfinish = () => old.remove();
      copy.animate([{opacity: 0, transform: 'translateY(' + offset + 'px)'}, {opacity: 1, transform: 'none'}],
        {duration: 210, easing: 'cubic-bezier(.22,.75,.25,1)'});
    }

    function select(link, hover = false) {
      clearTimeout(peekTimer);
      if (selected !== link) selected?.removeAttribute('data-current');
      selected = link;
      marker.classList.toggle('active', !!link);
      if (!link) {
        preview.hidden = true;
        preview.replaceChildren();
        return;
      }
      link.setAttribute('data-current', '');
      alignMarker();
      if (hover && !reduced.matches) peekTimer = setTimeout(() => showPreview(link), 90);
      else showPreview(link);
    }

    // All links and previews come from the public catalogue or the native search result.
    function row(link, number, info, heading, detail) {
      const label = document.createElement('span');
      label.className = 'search-kind';
      label.textContent = info?.section?.replace(/\s*\/\s*/, ' · ') ||
        (link.pathname.startsWith('/works/') ? '作品' : '文字');
      const suffix = '· ' + label.textContent.split(' · ').at(-1);
      if (heading.textContent.endsWith(suffix)) heading.textContent = heading.textContent.slice(0, -suffix.length).trimEnd();
      link.parentElement.value = number;
      const index = document.createElement('i');
      index.setAttribute('aria-hidden', 'true');
      index.textContent = String(number).padStart(2, '0');
      link.replaceChildren(index, heading, label);
      link.parentElement.querySelector('button')?.remove();
      if (!detail) return;
      const line = document.createElement('span');
      line.className = 'search-result';
      line.id = (shelf.contains(link) ? 'browse-note-' : 'hit-note-') + number;
      line.textContent = detail.replace(/\s+/g, ' ').replace(/\.{3}$/, '…');
      const fold = document.createElement('span');
      fold.className = 'search-excerpt';
      fold.append(line);
      link.append(fold);
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'search-expand';
      toggle.setAttribute('aria-label', heading.textContent + '的摘要');
      toggle.setAttribute('aria-controls', line.id);
      toggle.setAttribute('aria-expanded', 'false');
      link.parentElement.append(toggle);
    }

    function populateShelf() {
      const items = Object.entries(entries);
      const works = items.filter(([, item]) => item.work).length;
      counts.textContent = (items.length - works) + ' 篇文字　·　' + works + ' 件作品';
      items.forEach(([url, info], i) => {
        const li = document.createElement('li');
        li.className = 'local-search-hit-item';
        const link = document.createElement('a');
        link.href = url;
        const heading = document.createElement('span');
        heading.className = 'search-result-title';
        heading.textContent = info.title;
        li.append(link);
        shelf.append(li);
        row(link, i + 1, info, heading, info.summary);
      });
    }

    rail.addEventListener('click', event => {
      const button = event.target.closest('.search-expand');
      if (!button) return;
      const expanding = button.getAttribute('aria-expanded') !== 'true';
      rail.querySelectorAll('[aria-expanded=true]').forEach(b => b.setAttribute('aria-expanded', 'false'));
      button.setAttribute('aria-expanded', String(expanding));
      const item = button.parentElement;
      select(item.querySelector('a'));
      const reveal = () => {
        if (open && item.isConnected && expanding) item.scrollIntoView({block: 'nearest', behavior: 'instant'});
      };
      if (reduced.matches) reveal();
      else item.querySelector('.search-excerpt').addEventListener('transitionend', reveal, {once: true});
    });
    rail.addEventListener('pointerover', event => {
      const link = event.target.closest('li')?.querySelector('a');
      if (!pending && event.pointerType !== 'touch' && link && link !== selected) select(link, true);
    });
    rail.addEventListener('focusin', event => {
      const link = event.target.closest('li')?.querySelector('a');
      if (link && !pending) select(link);
    });

    // Don't capture a tap or a vertical scroll. A deliberate right drag on the
    // list reveals the actual page underneath, even if the reader turns back.
    let drag;
    rail.addEventListener('pointerdown', event => {
      if (!narrow.matches || reduced.matches || closing || event.pointerType !== 'touch' || !event.isPrimary) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width: drawer.offsetWidth, progress: 0 };
    });
    rail.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const x = event.clientX - drag.x;
      const y = Math.abs(event.clientY - drag.y);
      if (!drag.captured) {
        if (Math.max(Math.abs(x), y) < 10) return;
        if (x < y * 1.4) { drag = null; return; }
        rail.setPointerCapture(event.pointerId);
        drag.captured = true;
        root.classList.add('search-drag');
      }
      drag.progress = Math.max(0, Math.min(1, x / drag.width));
      root.style.setProperty('--reveal', drag.progress);
    });
    function finishDrag(event) {
      if (!drag || (event && drag.id !== event.pointerId)) return;
      const dismiss = drag.progress > .28 && event?.type === 'pointerup' && !closing;
      drag = null;
      root.classList.remove('search-drag');
      root.style.removeProperty('--reveal');
      if (dismiss) {
        root.classList.add('search-dismiss');
        close.click();
      }
    }
    rail.addEventListener('pointerup', finishDrag);
    rail.addEventListener('pointercancel', finishDrag);
    rail.addEventListener('lostpointercapture', event => {
      // Touch capture first transfers from the original link to the list.
      if (event.target === rail) finishDrag(event);
    });

    function presentResults() {
      const list = results.querySelector('.search-result-list');
      if (!list || results.hidden || pending) return;
      const term = input.value.trim().toLowerCase();
      const words = term.split(/[-\s]+/).filter(Boolean);
      const matches = text => words.some(word => text?.toLowerCase().includes(word));
      let index = 0;
      for (const link of list.querySelectorAll('a')) {
        const heading = link.querySelector('.search-result-title');
        if (!heading) continue;
        const snippet = link.querySelector('.search-result');
        if (!original.has(link)) original.set(link, {title: heading.textContent, excerpt: snippet?.textContent});
        const { title, excerpt } = original.get(link);
        const info = entries?.[link.pathname];
        const short = info?.title || title;
        const section = info?.section || '';
        const summary = info?.summary || '';
        // Keep the matched exercise number or body fragment when the concise
        // editorial label alone doesn't explain why this result was returned.
        const detail = matches(short) || matches(section) || matches(summary) ? summary || excerpt
          : matches(title) ? title.split(/[-、]/).find(matches) || title : excerpt || summary;
        heading.title = title;
        heading.textContent = short;
        row(link, ++index, info, heading, detail);
        const label = link.querySelector('.search-kind');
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
      if (exact && exact !== list.firstElementChild) {
        list.prepend(exact);
        [...list.children].forEach((item, i) => {
          item.value = i + 1;
          item.querySelector('i').textContent = String(i + 1).padStart(2, '0');
        });
      }
    }

    function refreshSelection(keep = false) {
      if (!open || closing || pending) return;
      const items = links();
      const active = keep && items.find(a => a.pathname === selected?.pathname);
      if (!active) rail.scrollTop = 0;
      select(active || items[0]);
    }

    function loadLabels() {
      if (loading) return;
      loading = fetch('/search-labels.json?v=20261219c').then(response => {
        if (!response.ok) throw new Error('No catalogue');
        return response.json();
      }).then(data => {
        entries = data;
        populateShelf();
        presentResults();
        refreshSelection(true);
      }).catch(() => {
        counts.textContent = '可直接输入关键词';
        loading = null;
        updateField();
      });
    }

    function updateField() {
      const active = !!input.value.trim();
      const hits = !!results.querySelector('.local-search-hit-item');
      measure.textContent = input.value || input.placeholder;
      clear.hidden = !input.value;
      counts.hidden = active;
      // Hold the previous list in place through the native search debounce.
      shelf.hidden = active && (!pending || hits || shelf.hidden);
      shelf.inert = pending;
      stats.hidden = !active;
      other.hidden = active ? (hits || pending) : !!(entries || loading);
      results.hidden = !active || !hits;
    }

    input.addEventListener('input', () => {
      pending = !!input.value.trim();
      openFirst = false;
      clearTimeout(peekTimer);
      results.inert = pending;
      dialog.classList.toggle('search-pending', pending);
      updateField();
      if (!pending) refreshSelection();
    });
    new MutationObserver(() => {
      pending = false;
      results.inert = false;
      dialog.classList.remove('search-pending');
      updateField();
      presentResults();
      refreshSelection();
      if (openFirst && open && !closing && document.activeElement === input) results.querySelector('a[href]')?.click();
      openFirst = false;
    }).observe(stats, {childList: true});

    function sizePanel() {
      const view = window.visualViewport;
      const height = view?.height || innerHeight;
      dialog.classList.toggle('is-compact', height < 420);
      dialog.style.setProperty('--view-height', height + 'px');
      dialog.style.setProperty('--view-top', (view?.offsetTop || 0) + 'px');
      alignMarker();
      if (selected && !pending && !narrow.matches) showPreview(selected);
    }

    const openButton = () => document.querySelector('#search-button > .search');
    function setOrigin() {
      const bounds = openButton()?.getBoundingClientRect();
      const width = drawer.offsetWidth;
      const x = bounds && bounds.bottom > 0 && bounds.top < innerHeight
        ? bounds.left + bounds.width / 2 - (root.clientWidth - width) : width - 32;
      drawer.style.setProperty('--from-x', Math.max(28, Math.min(width - 28, x)) + 'px');
      drawer.style.setProperty('--from-y', Math.max(24, Math.min(88, (bounds?.top || 0) + 20)) + 'px');
      root.style.setProperty('--read-origin', (scrollY + innerHeight / 2) + 'px');
      root.style.setProperty('--search-gap', document.body.style.paddingRight || '0px');
    }

    // The native mask and dialog each wait for their own animationend to close.
    // Use transitions on descendants so they cannot end the dialog prematurely.
    const observer = new MutationObserver(() => {
      const visible = dialog.style.display === 'block';
      if (visible && dialog.style.animationName === 'search_close') {
        closing = true;
        finishDrag();
        clearTimeout(peekTimer);
        openFirst = false;
        root.classList.remove('search-open');
        return;
      }
      if (visible === open) return;
      open = visible;
      if (open) {
        closing = false;
        setOrigin();
        root.classList.add('search-locked');
        sizePanel();
        window.addEventListener('resize', sizePanel);
        window.visualViewport?.addEventListener('resize', sizePanel);
        window.visualViewport?.addEventListener('scroll', sizePanel);
        loadLabels();
        updateField();
        refreshSelection(true);
        // Commit the collapsed geometry before starting the reversible transition.
        drawer.getBoundingClientRect();
        root.classList.add('search-open');
        input.focus({preventScroll: true});
      } else {
        root.classList.remove('search-locked', 'search-open', 'search-dismiss');
        closing = false;
        window.removeEventListener('resize', sizePanel);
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
        if (open && !closing && document.activeElement === dialog) input.focus({preventScroll: true});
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
      if (closing) return;
      if (event.isComposing || event.keyCode === 229) {
        if (event.key === 'Escape') event.stopPropagation();
        return;
      }
      const plain = !event.altKey && !event.metaKey && !event.ctrlKey && !event.shiftKey;
      if (event.key === 'Escape') openFirst = false;
      if (plain && event.key === 'Enter' && event.target === input) {
        event.preventDefault();
        if (pending) openFirst = true;
        else (selected?.isConnected ? selected : links()[0])?.click();
        return;
      }
      if (plain && !pending && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        const items = links();
        const current = items.indexOf(event.target);
        if (items.length && (current >= 0 || event.target === input)) {
          event.preventDefault();
          const next = current + (event.key === 'ArrowDown' ? 1 : -1);
          const target = items[next] || (current < 0 ? items.at(-1) : input);
          tabbedAway = target !== input;
          target.focus();
        }
      }
      if (event.key !== 'Tab') return;
      tabbedAway = event.target === input;
      const controls = [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href]')]
        .filter(node => node.tabIndex >= 0 && !node.closest('[inert]') && node.getClientRects().length && getComputedStyle(node).visibility === 'visible');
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
