'use strict';

const { existsSync } = require('node:fs');
const { join } = require('node:path');
const { escapeHTML, unescapeHTML } = require('hexo-util');
const { publicationDates } = require('../lib/updates-feed.cjs');
const { cardFor } = require('../lib/share-cards.cjs');

const escape = str => escapeHTML(String(str)).replaceAll('&#x2F;', '/');
const meta = (key, value) => '<meta ' + (/^(og|article):/.test(key) ? 'property' : 'name') +
  '="' + key + '" content="' + escape(value) + '">';

function describe(page, key, config, info, author) {
  const absolute = path => new URL(path, config.url).href;
  const person = { '@type': 'Person', '@id': absolute('/about/#person'),
    name: config.editorial_signature || config.author, url: absolute('/about/') };
  const base = { '@context': 'https://schema.org', inLanguage: config.language, ...info };
  if (!key) return { ...base, '@type': 'WebSite', alternateName: ['窄门', new URL(info.url).hostname], author: person };
  if (key === 'about/') return { ...base, '@type': 'ProfilePage', mainEntity: { ...person,
    sameAs: ['https://github.com/yanzhuang-h', 'https://blog.csdn.net/m0_64615322'] } };
  if (page.__post) {
    const dates = publicationDates(page, config);
    return { ...base, '@type': 'BlogPosting', headline: page.title, mainEntityOfPage: info.url,
      author: author && author !== person.name ? { ...person, name: author } : person,
      datePublished: dates.published, dateModified: dates.updated };
  }
  if (page.singleWork) {
    const project = page.singleWork;
    const repository = project.links.find(([, href]) => /^https:\/\/github\.com\/[^/]+\/[^/?#]+\/?$/.test(href));
    const preprint = project.links.find(([, href]) => href.startsWith('https://arxiv.org/abs/'));
    const code = repository && { '@type': 'SoftwareSourceCode', codeRepository: repository[1] };
    return { ...base, '@type': 'CreativeWork', creator: person, genre: project.kind,
      alternativeHeadline: project.name, ...(preprint ? {
        citation: { '@type': 'ScholarlyArticle', url: preprint[1] }, hasPart: code,
      } : code) };
  }
  if (page.layout === 'series') {
    return { ...base, '@type': 'CreativeWorkSeries', creator: person,
      hasPart: (page.episodes || []).filter(ep => !ep.draft && ep.published !== false && ep.publish !== false)
        .map(ep => ({ '@type': 'Episode', name: ep.title, identifier: ep.number,
          url: info.url + '#' + ep.number.toLowerCase(), datePublished: ep.premiered, sameAs: ep.watch })) };
  }
  if (key === 'works/' || page.type === 'editorial-language') {
    const items = key === 'works/' ? [
      ...page.gallery.map(work => ({ url: work.url || 'works/' + work.id + '/', title: work.title })),
      ...page.works,
    ] : page.years.flatMap(group => group.posts);
    return { ...base, '@type': 'CollectionPage', mainEntity: { '@type': 'ItemList',
      itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1,
        name: item.shortTitle || item.title, url: absolute(item.url) })) } };
  }
  return { ...base, '@type': /^(archives|tags|categories|page)\//.test(key) ? 'CollectionPage' : 'WebPage' };
}

// Keep Butterfly's canonical URL, styles, article tags and feed links. Replace
// just the defaults for social cards and its (sometimes empty) JSON-LD block.
hexo.extend.filter.register('_after_html_render', function (html, { page }) {
  const end = html.indexOf('</head>');
  if (end === -1) return html;
  let head = html.slice(0, end);
  const canonical = head.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!canonical) return html;
  const url = new URL(unescapeHTML(canonical), this.config.url);
  const key = url.pathname.slice(1);
  const existing = field => unescapeHTML(head.match(new RegExp('<meta (?:property|name)="' + field +
    '" content="([^"]*)"'))?.[1] || '');
  const site = this.config.title;
  const documentTitle = unescapeHTML(head.match(/<title>([^<]+)<\/title>/)?.[1] || '').split(' | ')[0];
  const name = (key && (page.title || documentTitle)) || existing('og:title') || site;
  const card = cardFor(key, name);
  const description = String(card?.description || page.description || existing('description') ||
    this.config.description).replace(/\s+/g, ' ').trim();
  const fallback = key.startsWith('works/') ? 'works' : /^(posts|archives|tags|categories|language)\//.test(key) ? 'language' : 'home';
  const id = card && existsSync(join(this.source_dir, 'img/share', card.id + '.jpg')) ? card.id : fallback;
  const image = new URL('/img/share/' + id + '.jpg', this.config.url).href;
  const alt = id === card?.id ? [card.section, card.heading, card.subtitle].filter(Boolean).join(' · ') : site;
  const title = page.__post && card ? card.heading : [name, card?.subtitle].filter(Boolean).join(' · ');
  const data = describe(page, key, this.config, { url: url.href, name, image, description }, existing('author'));
  const tags = {
    description, 'og:type': page.__post ? 'article' : 'website', 'og:locale': this.config.language.replace('-', '_'),
    'og:site_name': site, 'og:url': url.href, 'og:title': title, 'og:description': description,
    'og:image': image, 'og:image:type': 'image/jpeg', 'og:image:width': 1200, 'og:image:height': 630,
    'og:image:alt': alt, 'twitter:card': 'summary_large_image', 'twitter:title': title,
    'twitter:description': description, 'twitter:image': image, 'twitter:image:alt': alt,
  };
  if (page.__post) Object.assign(tags, {
    'article:author': data.author.name, 'article:published_time': data.datePublished, 'article:modified_time': data.dateModified,
  });
  head = head.replace(/<meta (?:property|name)="(?:description|og:[^"]+|twitter:[^"]+|article:(?:author|published_time|modified_time))"[^>]*>/g, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return head + Object.entries(tags).map(([field, value]) => meta(field, value)).join('') +
    '<script type="application/ld+json">' + json + '</script>' + html.slice(end);
}, 30);
