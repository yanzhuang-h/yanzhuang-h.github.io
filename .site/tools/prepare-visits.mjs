// Run only during publication. The public page carries a fallback for readers
// who can reach GitHub Pages but cannot reach the cross-origin Worker.
import { readFile, writeFile } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';

const page = new URL('../public/guestbook/index.html', import.meta.url);
const previous = 'https://huzhuangyan.com/guestbook/';
const slot = /<script id="visit-snapshot" type="application\/json">([\s\S]*?)<\/script>/;
const html = await readFile(page, 'utf8');
const endpoint = html.match(/<meta name="visit-endpoint" content="([^"]+)"/)?.[1];
if (endpoint !== 'https://huzhuangyan-visits.huzhuangyan.workers.dev' || !slot.test(html)) {
  throw new Error('Check the guestbook endpoint and snapshot slot.');
}

const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s)
  && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const isCount = n => Number.isSafeInteger(n) && n >= 0;

// Only the two public aggregates may enter the page. Never copy arbitrary
// response fields, letters, or the individual locations hidden in "other".
function clean({since, days, regions}, period, asOf) {
  if (!isDate(since) || !Array.isArray(days) || !days.length || days.length > period ||
      !Array.isArray(regions) || regions.length > 300 ||
      !Number.isSafeInteger(asOf) || asOf < 1 || asOf > Date.now() + 300_000) {
    throw new Error('Invalid summary');
  }
  const daily = days.map(({date, count}, i) => {
    if (!isDate(date) || date < since || !isCount(count) ||
        (i && Date.parse(date) - Date.parse(days[i - 1].date) !== 86400000)) {
      throw new Error('Invalid daily counts');
    }
    return {date, count};
  });
  const areas = regions.map(({name, count}) => {
    if (typeof name !== 'string' || !isCount(count) ||
        !(/^(other|unknown)$/.test(name) || (/^[A-Z]{2}$/.test(name) && count >= 5))) {
      throw new Error('Invalid region');
    }
    return {name, count};
  });
  const total = rows => rows.reduce((sum, row) => sum + row.count, 0);
  if (total(daily) !== total(areas)) throw new Error('Inconsistent counts');
  return {since, days: daily, regions: areas, asOf};
}

async function read(url) {
  const response = await fetch(url, {redirect: 'error', signal: AbortSignal.timeout(6500)});
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response;
}

let prior;
async function collect(period) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await read(endpoint + '/summary?days=' + period);
      const date = Date.parse(res.headers.get('date'));
      return clean(await res.json(), period, Number.isFinite(date) ? date : Date.now());
    } catch {
      if (attempt < 2) await pause(500 * (attempt + 1));
    }
  }
  // A temporary outage must not replace the last working copy with zeros.
  console.warn('::warning::Reusing the previous ' + period + '-day guestbook summary.');
  prior ??= read(previous).then(r => r.text()).then(s => JSON.parse(s.match(slot)?.[1] || '{}'));
  const saved = (await prior)[period];
  if (!saved) throw new Error('Missing public summary for ' + period + ' days');
  return clean(saved, period, saved.asOf);
}

const periods = [7, 30];
const entries = await Promise.all(periods.map(async days => [days, await collect(days)]));
const payload = JSON.stringify(Object.fromEntries(entries)).replace(/</g, '\\u003c');
await writeFile(page, html.replace(slot, tag => tag.slice(0, tag.indexOf('>') + 1) + payload + '</script>'));
for (const [days, data] of entries) console.log('Guestbook', days, 'days as of', new Date(data.asOf).toISOString());
