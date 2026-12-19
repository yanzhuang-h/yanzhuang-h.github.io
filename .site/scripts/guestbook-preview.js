'use strict';

// Static previews and Hexo's dev server share only the public aggregates.
// Publishing gets its own fresh copy in the Pages job, never this cache.
const fs = require('node:fs/promises');
const path = require('node:path');
const { previous, slot, clean } = require('../lib/visit-summaries.cjs');
const cache = path.join(hexo.base_dir, 'visits.local.json');
const periods = [7, 30];

function verified(raw) {
  return Object.fromEntries(periods.map(n => [n, clean(raw[n], n, raw[n].asOf)]));
}

if (!process.env.CI) {
  hexo.extend.filter.register('_after_html_render', async function (html, {page}) {
    if (page.type !== 'guestbook' || !slot.test(html)) return html;
    let saved;
    try {
      saved = verified(JSON.parse(await fs.readFile(cache, 'utf8')));
    } catch (error) {
      if (error.code !== 'ENOENT') this.log.warn('Skipping invalid local visit totals.');
    }

    // Ordinary builds stay offline. The preview command can refresh the
    // public snapshot, even when workers.dev is unreachable from this machine.
    if (this.env.cmd === 'server' || this.env.args['preview-visits']) {
      try {
        const res = await fetch(previous, {redirect: 'error', signal: AbortSignal.timeout(5000)});
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const published = verified(JSON.parse((await res.text()).match(slot)?.[1] || '{}'));
        if (!saved || published[30].asOf > saved[30].asOf) {
          saved = published;
          await fs.writeFile(cache, JSON.stringify(saved));
        }
      } catch {
        this.log.warn('Public visit snapshot unavailable. Keeping the last local copy, if any.');
      }
    }
    if (!saved) return html;
    const data = JSON.stringify(saved).replace(/</g, '\\u003c');
    return html.replace(slot, tag => tag.replace('>{}</script>', '>' + data + '</script>'));
  });
}
