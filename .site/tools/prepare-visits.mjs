// Run only during publication. The public page carries a fallback for readers
// who can reach GitHub Pages but cannot reach the cross-origin Worker.
import { readFile, writeFile } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';
import summaries from '../lib/visit-summaries.cjs';
const { previous, slot, clean } = summaries;

const page = new URL('../public/guestbook/index.html', import.meta.url);
const html = await readFile(page, 'utf8');
const endpoint = html.match(/<meta name="visit-endpoint" content="([^"]+)"/)?.[1];
if (endpoint !== 'https://huzhuangyan-visits.huzhuangyan.workers.dev' || !slot.test(html)) {
  throw new Error('Check the guestbook endpoint and snapshot slot.');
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
