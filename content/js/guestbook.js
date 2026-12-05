(() => {
  const panel = document.getElementById('visit-summary');
  const endpoint = document.querySelector('meta[name="visit-endpoint"]')?.content.trim();
  if (!panel || !endpoint) return;
  const service = new URL(endpoint.replace(/\/+$/, '') + '/summary', location.href);
  const loopback = hostname => ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  const production = ['https://huzhuangyan.com', 'https://www.huzhuangyan.com'].includes(location.origin);
  if (!production && !(loopback(location.hostname) && loopback(service.hostname))) return;

  const find = id => document.getElementById(id);
  const buttons = panel.querySelectorAll('[data-visit-days]');
  const numbers = new Intl.NumberFormat('zh-CN');
  const names = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames('zh-CN', {type: 'region'}) : null;
  const labels = {TW: '中国台湾', unknown: '未知', other: '其他'};
  const isDate = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value);
  const isCount = value => Number.isSafeInteger(value) && value >= 0;
  const breakdown = find('visit-breakdown');
  const feedback = find('visit-feedback');
  const retry = find('visit-retry');
  let selectedPeriod = 30;
  let currentRequest;
  const art = find('visit-landscape');
  const slider = find('visit-day-slider');
  const regionSelect = find('visit-region-select');
  const daily = find('visit-daily');
  const plot = {left: 14, right: 546, baseline: 207, height: 148};
  let ridge = [];
  let selectedDate;

  function printRegion() {
    const code = regionSelect.value;
    const imprint = find('visit-postmark-code');
    imprint.textContent = labels[code] ?? code;
    imprint.classList.toggle('long-label', imprint.textContent.length > 2);
    find('visit-postmark').setAttribute('visibility', code ? 'visible' : 'hidden');
  }

  function showRegions(regions, period) {
    const previous = regionSelect.value;
    regionSelect.replaceChildren();
    for (const {name, count} of regions) {
      const title = labels[name] ?? names?.of(name) ?? name;
      const text = `${title} · ${numbers.format(count)} 次`;
      regionSelect.add(new Option(text, name));
    }
    if (regions.some(region => region.name === previous)) regionSelect.value = previous;
    regionSelect.disabled = regions.length <= 1;
    regionSelect.labels[0].textContent = regions.length > 1 ? '换一枚邮戳' : '来访邮戳';
    find('visit-geography').hidden = !regions.length;
    const note = find('visit-region-note');
    note.hidden = !regions.length;
    note.textContent = `邮戳是近 ${period} 天各网络出口地区的浏览总数。`;
    printRegion();
  }

  regionSelect.addEventListener('change', printRegion);

  // Horizontal tangents keep every interval between its two observed heights.
  function trace(points) {
    let path = `M0 ${points[0].y} H${points[0].x}`;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const inset = (b.x - a.x) * .29;
      path += ` C${a.x + inset} ${a.y} ${b.x - inset} ${b.y} ${b.x} ${b.y}`;
    }
    return path + ' H560';
  }

  function selectDay(index) {
    const day = ridge[index];
    selectedDate = day.date;
    slider.value = index;
    const shortDate = day.date.slice(5).replace('-', ' / ');
    const readout = `${day.date}，${numbers.format(day.count)} 次浏览`;
    slider.setAttribute('aria-valuetext', readout);
    find('visit-day-date').dateTime = day.date;
    find('visit-day-date').textContent = shortDate;
    find('visit-day-count').textContent = numbers.format(day.count);
    find('visit-marker').setAttribute('transform', `translate(${day.x} ${day.y})`);
  }

  function drawStamp(days) {
    const peak = Math.max(1, ...days.map(day => day.count));
    ridge = days.map((day, i) => ({
      ...day,
      x: days.length === 1 ? 280 : plot.left + i * (plot.right - plot.left) / (days.length - 1),
      y: plot.baseline - day.count / peak * plot.height
    }));
    const outline = trace(ridge);
    find('visit-ridgeline').setAttribute('d', outline);
    find('visit-mountain-shape').setAttribute('d', outline + ' V264 H0 Z');
    const engraving = find('visit-engraving');
    engraving.replaceChildren();
    // Successive printed contours descend from the single data-bearing edge.
    for (let i = 1; i <= 32; i++) {
      const depth = i / 33;
      const line = document.createElementNS(art.namespaceURI, 'path');
      const contour = ridge.map(p => ({ x: p.x, y: p.y + (274 - p.y) * depth }));
      line.setAttribute('d', trace(contour));
      engraving.appendChild(line);
    }
    slider.max = days.length - 1;
    slider.disabled = days.length === 1;
    const previous = ridge.findIndex(day => day.date === selectedDate);
    selectDay(previous < 0 ? ridge.length - 1 : previous);
  }

  slider.addEventListener('input', () => selectDay(Number(slider.value)));
  function selectFromArt(event) {
    if (!ridge.length) return;
    const box = art.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width * 560;
    const fraction = Math.max(0, Math.min(1, (x - plot.left) / (plot.right - plot.left)));
    selectDay(Math.round(fraction * (ridge.length - 1)));
  }
  art.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    art.setPointerCapture(event.pointerId);
    selectFromArt(event);
  });
  art.addEventListener('pointermove', event => {
    if (art.hasPointerCapture(event.pointerId)) selectFromArt(event);
  });

  function showNotice(message) {
    breakdown.hidden = true;
    feedback.textContent = message;
    retry.hidden = false;
  }

  function showSummary(data, period) {
    const {since, days, regions} = data;
    if ((since !== null && !isDate(since)) || !Array.isArray(days) || !Array.isArray(regions) ||
        days.length > period || (since === null && days.length) ||
        !days.every(day => isDate(day.date) && isCount(day.count)) ||
        !regions.every(region => /^(?:[A-Z]{2}|other|unknown)$/.test(region.name) && isCount(region.count))) {
      throw new Error('Invalid visit summary');
    }

    if (!days.length) {
      showNotice('这段时间尚无浏览记录。');
      return;
    }
    feedback.textContent = '';
    const total = days.reduce((sum, day) => sum + day.count, 0);
    find('visit-period').textContent = `近 ${period} 天`;
    find('visit-count').textContent = numbers.format(total);

    const rows = find('visit-rows');
    const axis = find('visit-axis');
    rows.replaceChildren();
    axis.replaceChildren();
    drawStamp(days);
    for (const {date, count} of days) {
      const row = rows.insertRow();
      row.insertCell().textContent = date;
      row.insertCell().textContent = numbers.format(count);
    }
    for (const date of new Set([days[0].date, days[days.length - 1].date])) {
      const label = document.createElement('span');
      label.textContent = date.slice(5).replace('-', '/');
      axis.appendChild(label);
    }
    find('visit-since').textContent = `山脊从左到右，越高表示当天浏览越多。自 ${since.replaceAll('-', '.')} 起，按北京时间计。`;
    showRegions(regions, period);
    daily.hidden = false;
    breakdown.hidden = false;
    if (document.activeElement === retry) panel.querySelector('[aria-pressed="true"]').focus();
    retry.hidden = true;
  }

  async function load(period) {
    currentRequest?.abort();
    const request = new AbortController();
    currentRequest = request;
    selectedPeriod = period;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.visitDays) === period)));
    breakdown.hidden = true;
    daily.hidden = true;
    feedback.textContent = '正在读取来访记录…';
    const timer = setTimeout(() => request.abort(), 12000);
    panel.setAttribute('aria-busy', 'true');
    try {
      const url = new URL(service);
      url.searchParams.set('days', period);
      const response = await fetch(url, {signal: request.signal, credentials: 'omit', referrerPolicy: 'no-referrer'});
      if (!response.ok) throw new Error('Summary unavailable');
      const data = await response.json();
      if (!request.signal.aborted) showSummary(data, period);
    } catch {
      if (request === currentRequest) showNotice('来访记录暂时读不到，请稍后再试。');
    } finally {
      clearTimeout(timer);
      if (request === currentRequest) panel.removeAttribute('aria-busy');
    }
  }

  buttons.forEach(button => button.addEventListener('click', () => load(Number(button.dataset.visitDays))));
  retry.addEventListener('click', () => load(selectedPeriod));
  panel.querySelector('.visit-ranges').hidden = false;
  load(30);
})();
