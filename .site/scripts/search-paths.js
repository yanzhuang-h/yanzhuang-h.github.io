'use strict';

const catalogueTitles = require('../lib/catalogue-titles.cjs');
const { cardFor } = require('../lib/share-cards.cjs');
const { unescapeHTML } = require('hexo-util');

// The index contains both writing and works. Keep Butterfly's live count neutral.
hexo.extend.filter.register('before_generate', function () {
  const { i18n } = this.theme;
  i18n.set('zh-CN', {
    ...i18n.get('zh-CN'),
    'search.local_search.hits_stats': '共 ${hits} 条结果',
    'search.local_search.hits_empty': '没有找到相关内容'
  });
});

// Hexo 8 may expose a leading slash in post.path. SearchDB also prefixes
// config.root, producing //posts/... links that browsers treat as another host.
hexo.extend.filter.register('after_generate', async function () {
  const search = hexo.config.search;
  if (!search || !search.path || !search.path.endsWith('.xml')) return;
  const stream = hexo.route.get(search.path);
  if (!stream) return;
  let xml = '';
  for await (const chunk of stream) xml += chunk.toString();
  const fixed = xml.replace(/<url>\/{2,}/g, '<url>/')
    .replace(/[a-z]:[\\/]Users[\\/][^<>\/\\&\s]+/gi, '~').replace(
    /<url>\/(posts\/[^<]+)<\/url>\s*<content><!\[CDATA\[/g,
    (prefix, path) => {
      const alias = catalogueTitles[path];
      return alias ? prefix + alias.join(' · ') + '\n' : prefix;
    }
  );
  if (fixed !== xml) hexo.route.set(search.path, fixed);

  // Keep display copy out of the text used for matching and ranking. Only
  // entries in the published index can supply a label or a preview.
  const entries = new Map();
  const published = new Map(hexo.locals.get('posts').toArray()
    .map(post => [post.path.replace(/^\/+/, ''), post.date.valueOf()]));
  const descriptions = new Map(hexo.locals.get('pages').toArray()
    .filter(page => page.type === 'work' && page.description && page.published !== false && !page.draft)
    .map(page => [page.path.replace(/^\/+/, '').replace(/\/index\.html$/, '/'), page.description]));
  for (const [, name, url] of fixed.matchAll(/<title>([^<]+)<\/title>\s*<url>\/(posts\/[^<]+|works\/[^<]+)<\/url>/g)) {
    const card = cardFor(url);
    const work = url.startsWith('works/');
    entries.set('/' + url, {
      work, title: catalogueTitles[url]?.[0] || unescapeHTML(name), section: card?.section,
      summary: card?.description || descriptions.get(url) || card?.subtitle
    });
  }
  // Only the unfiltered shelf has an editorial order. Queries keep SearchDB's ranking.
  const featured = ['/posts/84e116002afa105a.html', '/works/site/', '/works/at/', '/works/aitc/', '/works/forgecode/'];
  const order = ([url, item]) => {
    const rank = featured.indexOf(url);
    return rank >= 0 ? rank : featured.length + (item.work ? 0 : 1);
  };
  const labels = [...entries].sort((a, b) => order(a) - order(b) ||
    (published.get(b[0].slice(1)) || 0) - (published.get(a[0].slice(1)) || 0));
  hexo.route.set('search-labels.json', JSON.stringify(Object.fromEntries(labels)));
});
