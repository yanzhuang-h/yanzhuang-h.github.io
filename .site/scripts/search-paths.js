'use strict';

const catalogueTitles = require('../lib/catalogue-titles.cjs');
const { cardFor } = require('../lib/share-cards.cjs');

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
  const entries = {};
  for (const [, url] of fixed.matchAll(/<url>\/(posts\/[^<]+|works\/[^<]+)<\/url>/g)) {
    const card = cardFor(url);
    const work = url.startsWith('works/');
    entries['/' + url] = {
      work, title: catalogueTitles[url]?.[0], section: card?.section,
      summary: card?.description || card?.subtitle
    };
  }
  hexo.route.set('search-labels.json', JSON.stringify(entries));
});
