'use strict';

const { escapeHTML } = require('hexo-util');
const catalogueTitles = require('../lib/catalogue-titles.cjs');

const seriesTags = new Map([['算法训练营', '算法'], ['Python 数据分析', '数据分析']]);
const cleanPath = path => path.replace(/^\/+/, '');
const seriesOf = path => catalogueTitles[path]?.[1]?.split(' · ')[0];
// Keep internal URLs legible to feed and static link checkers as well as browsers.
const linkURL = (ctx, path) => escapeHTML(ctx.extend.helper.get('url_for').call(ctx, path)).replaceAll('&#x2F;', '/');

// Use the catalogue's short titles, but derive both order and membership from
// the published posts. An absent lesson should never lead to a dead link.
function seriesNav(key, posts, href) {
  const name = seriesOf(key);
  const tag = seriesTags.get(name);
  if (!tag) return '';
  const series = posts.sort('date').toArray()
    .filter(post => post.published !== false && post.publish !== false && post.draft !== true)
    .map(post => cleanPath(post.path))
    .filter(path => seriesOf(path) === name);
  const index = series.indexOf(key);
  if (index < 0 || series.length < 2) return '';
  const neighbor = (path, kind, label) => path
    ? '<a class="' + kind + '" href="' + href(path) + '"><small>' + label + '</small>' +
      escapeHTML(catalogueTitles[path][0]) + '</a>' : '';
  return '<nav class="neighbors" aria-label="同一系列的其他笔记">' +
    '<a class="sequence" href="' + href('tags/') + tag + '/">' + name +
    ' <span>' + (index + 1) + ' / ' + series.length + '</span></a><div>' +
    neighbor(series[index - 1], 'before', '← 上一篇') +
    neighbor(series[index + 1], 'after', '下一篇 →') + '</div></nav>';
}

function linkSketch(html) {
  const sketch = /<p>\s*(<img\b[^>]*\bsrc="[^"]*06e6ee1a3f279413bcd6da05\.png"[^>]*>)\s*<\/p>/;
  if (!sketch.test(html)) return html;
  let linked = false;
  // Match the implementation by its function name, not by the number of
  // intervening paragraphs or the syntax highlighter's line numbers.
  const body = html.replace(/<figure\b[^>]*>[\s\S]*?<\/figure>/g, figure => {
    if (linked || !/\bswapPairs\b/.test(figure)) return figure;
    linked = true;
    return figure.replace(/^<figure/, '<figure id="swap-pairs"');
  });
  return body.replace(sketch, (_, img) =>
    '<p id="sketch">' + img.replace(/ alt="[^"]*"/, ' alt="两两交换链表节点的手绘过程"') + '</p>' +
    (linked ? '<nav class="sketch-way"><a href="#swap-pairs">看这一步的代码 ↓</a></nav>' : ''));
}

// The recovered Markdown also serves as a record of the original publication.
hexo.extend.filter.register('after_post_render', function restoreLinks(post) {
  // The old editor exported missing links as the literal relative URL "null".
  if (post.source === '_posts/7501.md') {
    const section = linkURL(this, 'posts/33477.html') + '#242-有效的字母异位词';
    post.content = post.content.replace('<a href="null">242.有效字母异位词</a>',
      '<a href="' + section + '">242.有效字母异位词</a>');
  }
  if (post.source?.startsWith('_posts/')) {
    post.content = post.content.replace(/<a href="null">(暂?无)<\/a>/g, '$1');
  }
  if (post.source === '_posts/31824.md') {
    const url = this.extend.helper.get('url_for').call(this, 'posts/26966.html');
    post.content = post.content.replace(
      '准备写一篇有关了解Kaggle的博客',
      `准备写一篇有关了解<a href="${url}">Kaggle</a>的博客`
    );
  }
  return post;
}, 5);

function readingAuthor(page) {
  if ((page.__post || page.__page) && typeof page.author === 'string') return page.author.trim();
}

hexo.extend.filter.register('template_locals', function (locals) {
  const author = readingAuthor(locals.page);
  if (author && !locals.page.copyright_author) locals.page.copyright_author = author;
  const page = locals.page;
  if (locals.path === 'posts/29078.html') page.content = linkSketch(page.content);
  if (locals.path === 'posts/84e116002afa105a.html') {
    const href = path => linkURL(this, path);
    page.content = page.content
      .replace('那我愿意用这一篇。', '<span id="leave-a-trace">$&</span>')
      .replace(/<p>\s*<em><a href="\/manuscripts\/my-personal-website\/">读 11 月 11 日的手稿<\/a><\/em>\s*<\/p>/,
        '<p id="manuscript"><a class="paper-slip" href="' + href('manuscripts/my-personal-website/') +
        '"><time datetime="2026-11-11">11 月 11 日</time>读手稿 <span aria-hidden="true">↗</span></a></p>');
    page.content += '<aside class="essay-work" aria-label="相关作品">' +
      '<a href="' + href('works/#site') + '">网站、图文与短片 →</a> ' +
      '<a href="' + href('evolution/#paper-mountain') + '">展开作品《手风琴折山》 <span aria-hidden="true">→</span></a></aside>';
  }
  return locals;
});

// Butterfly reads these head tags from the blog settings. Keep the footer and
// shared theme fragments under the site owner's name.
hexo.extend.filter.register('_after_html_render', function (html, { page, site }) {
  const author = readingAuthor(page);
  const headEnd = html.indexOf('</head>');
  if (headEnd < 0) return html;
  let head = html.slice(0, headEnd);
  let body = html.slice(headEnd);
  // These small deferred scripts lay out the article heading and postage.
  // Have the final geometry in place for the browser's first snapshot.
  if (page.type === 'guestbook') {
    head += '<script defer blocking="render" src="' + linkURL(this, 'js/guestbook-letters.js') + '?v=20261219"></script>';
  }
  if (page.__post || page.type === 'resume' || page.type === 'manuscript') {
    const href = path => linkURL(this, path);
    const key = cleanPath(page.path);
    const [short, series] = catalogueTitles[key] || [];
    const attributes = short ? ' data-short="' + escapeHTML(short) + '" data-series="' + escapeHTML(series || '') + '"' : '';
    head += '<link rel="stylesheet" href="' + href('css/reader.css') + '"><script src="' +
      href('js/reader.js') + '" defer blocking="render"' + attributes + '></script>';
    const nav = page.__post && seriesNav(key, site.posts, href);
    if (nav) {
      body = body.replace(/<article\b[^>]*\bid="article-container"[^>]*>[\s\S]*?<\/article>/,
        article => article + nav);
    }
  }
  // Keep the theme's icon library if another icon is introduced later.
  if (['editorial-home', 'editorial-language', 'editorial-works'].includes(page.type)
    && !/\bfa-(?!(?:search|fw|bars|adjust|cog|spin|arrow-up|spinner|pulse|times)(?![\w-]))[a-z]/.test(html)) {
    head = head.replace('<link rel="stylesheet" href="/vendor/fontawesome/css/all.min.css">', '');
  }
  // Butterfly hints at its CDN on every page, even when MathJax is disabled.
  if (!page.mathjax) head = head.replace(/<link rel="preconnect" href="\/\/cdn\.jsdelivr\.net"\s*\/?>/, '');
  if (author) {
    head = head.replace(
      /(<meta (?:name|property)="(author|article:author|copyright)" content=")[^"]*/g,
      (_, prefix, field) => prefix + escapeHTML(field === 'copyright' ? page.copyright_author || author : author)
    );
  }
  return head + body;
});
