'use strict';

// Run after Hexo generation. Parse the actual static output without executing page scripts.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { projects } = require('../lib/featured-projects.json');

const origin = 'https://huzhuangyan.com';
const read = file => readFileSync(path.join(__dirname, '../public', file));
const html = route => new JSDOM(read(route.endsWith('/') ? route + 'index.html' : route).toString()).window.document;
const entries = file => [...new JSDOM(read(file).toString(), { contentType: 'application/xml' })
  .window.document.querySelectorAll('entry')];
const text = (entry, field) => entry.querySelector(field)?.textContent.trim();

// Compare URLs rather than headings: some titles have shorter names in the catalogue.
const posts = [...new Set([...html('/language/').querySelectorAll('a[href^="/posts/"]')]
  .map(a => a.getAttribute('href').split('#')[0]))];
assert.ok(posts.length >= 16, 'The public writing catalogue is incomplete');
const gallery = html('/works/');
const publicProjects = projects.filter(p => !p.draft && p.publish !== false && p.published !== false);
const series = [...gallery.querySelectorAll('.series-cover a')].map(a => a.getAttribute('href'));
assert.ok(series.includes('/works/at/'));
const works = [...publicProjects.map(p => p.id), ...series.map(url => url.split('/')[2])].map(id => {
  const route = '/works/' + id + '/';
  assert.ok(gallery.getElementById(id), 'Missing legacy anchor /works/#' + id);
  assert.ok(gallery.querySelector('a[href="' + route + '"]'), 'Missing gallery link ' + route);
  return route;
});
const search = entries('search.xml').map(entry => {
  const url = text(entry, 'url');
  assert.ok(text(entry, 'title') && text(entry, 'content'), 'Empty search entry ' + url);
  return url;
});
const privateText = /[a-z]:[\\/]Users[\\/]|\.obsidian[\\/]|xsec_token=|127\.0\.0\.1:\d+/i;
assert.doesNotMatch(read('search.xml').toString(), privateText);
assert.deepEqual(search.sort(), [...posts, ...works].sort(), 'Search must match the public catalogues exactly');
const labels = JSON.parse(read('search-labels.json'));
assert.doesNotMatch(JSON.stringify(labels), privateText);
assert.deepEqual(Object.keys(labels).sort(), search, 'Preview labels must match the public search index');
for (const [url, label] of Object.entries(labels)) {
  assert.equal(label.work, works.includes(url), 'Wrong search category for ' + url);
  assert.ok(label.title?.trim(), 'Missing search shelf title for ' + url);
}
const sitemap = new JSDOM(read('sitemap.xml').toString(), { contentType: 'application/xml' });
const urls = [...sitemap.window.document.querySelectorAll('loc')].map(node => node.textContent);
assert.equal(new Set(urls).size, urls.length, 'Duplicate sitemap location');
for (const url of urls) {
  const path = new URL(url).pathname;
  assert.equal(url, origin + path);
  assert.ok(!/\/(?:_drafts|manuscripts|archives)\//.test(path));
  if (/^\/(?:posts|works)\/.+/.test(path)) assert.ok(search.includes(path), url);
  read(decodeURIComponent(path).replace(/\/$/, '/index.html'));
}
for (const path of ['/', '/works/', '/language/', '/about/', ...search]) assert.ok(urls.includes(origin + path), path);
assert.equal(read('robots.txt').toString().trim(), 'Sitemap: ' + origin + '/sitemap.xml');

const feed = new Map(entries('atom.xml').map(entry => {
  const url = entry.querySelector('link').getAttribute('href');
  assert.equal(text(entry, 'id'), url, 'Atom entry ID for ' + url);
  return [url, entry];
}));

// Inspect the JPEG frame header too, so a thumbnail with the right meta tags cannot pass.
function checkCover(src) {
  const url = new URL(src);
  assert.equal(url.origin, origin, src);
  assert.match(url.pathname, /\.jpe?g$/i);
  const bytes = read(decodeURIComponent(url.pathname));
  assert.equal(bytes.readUInt16BE(0), 0xffd8, src);
  for (let pos = 2; pos + 9 < bytes.length && bytes[pos] === 0xff;) {
    const marker = bytes[pos + 1];
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      assert.deepEqual([bytes.readUInt16BE(pos + 7), bytes.readUInt16BE(pos + 5)], [1200, 630], src);
      return;
    }
    if (marker === 0xda) break;
    pos += 2 + bytes.readUInt16BE(pos + 2);
  }
  assert.fail('Missing JPEG frame in ' + src);
}

const covers = new Set();
function checkPage(route, types = []) {
  const { head } = html(route);
  const url = origin + route;
  const field = (selector, attr = 'content') => {
    const elements = head.querySelectorAll(selector);
    assert.equal(elements.length, 1, route + ' expected one ' + selector);
    const value = elements[0].getAttribute(attr)?.trim();
    assert.ok(value, route + ' empty ' + selector);
    return value;
  };
  const meta = key => field('meta[property="' + key + '"],meta[name="' + key + '"]');
  assert.equal(field('link[rel="canonical"]', 'href'), url);
  assert.equal(meta('og:url'), url);
  for (const key of ['title', 'description', 'image']) assert.equal(meta('twitter:' + key), meta('og:' + key), route + ' ' + key);
  assert.equal(meta('twitter:card'), 'summary_large_image');
  assert.equal(meta('og:image:width'), '1200');
  assert.equal(meta('og:image:height'), '630');
  assert.ok(!covers.has(meta('og:image')), 'Repeated share cover for ' + route);
  covers.add(meta('og:image'));
  assert.doesNotMatch(meta('og:description'), privateText);
  checkCover(meta('og:image'));

  const scripts = head.querySelectorAll('script[type="application/ld+json"]');
  assert.equal(scripts.length, 1, route + ' duplicate or missing JSON-LD');
  const nodes = [...scripts].flatMap(script => {
    assert.doesNotMatch(script.textContent, privateText);
    const data = JSON.parse(script.textContent);
    return data['@graph'] || data;
  });
  const page = nodes.find(node => {
    const kind = [node['@type']].flat();
    return (node.url || node['@id'] || '').split('#')[0] === url &&
      (types.length ? types.some(type => kind.includes(type)) : !!node['@type']);
  });
  assert.ok(page, route + ' missing canonical JSON-LD ' + types.join(' or '));
  assert.equal(page.image, meta('og:image'));
  if (route === '/about/') assert.equal(page.mainEntity['@type'], 'Person');
  if (route === '/works/' || route === '/language/') {
    const listed = page.mainEntity.itemListElement.map(item => new URL(item.url).pathname);
    assert.deepEqual(listed.sort(), [...(route === '/works/' ? works : posts)].sort());
  }
  if (types.includes('BlogPosting')) {
    const entry = feed.get(url);
    if (!entry && feed.size === 50) return; // The feed only keeps the latest 50.
    assert.ok(entry, 'Missing Atom entry ' + url);
    for (const [tag, property, key] of [['published', 'article:published_time', 'datePublished'], ['updated', 'article:modified_time', 'dateModified']]) {
      const expected = Date.parse(text(entry, tag));
      assert.ok(Number.isFinite(expected), route + ' Atom ' + tag);
      assert.equal(Date.parse(meta(property)), expected, route + ' ' + property);
      assert.equal(Date.parse(page[key]), expected, route + ' ' + key);
    }
  }
}

checkPage('/', ['WebSite']);
checkPage('/about/', ['ProfilePage']);
checkPage('/works/', ['CollectionPage']);
for (const route of ['/language/', '/guestbook/', '/evolution/', '/subscribe/', '/resume/']) checkPage(route);
for (const route of works) checkPage(route, series.includes(route) ? ['CreativeWorkSeries'] : ['CreativeWork', 'SoftwareSourceCode', 'SoftwareApplication', 'WebSite']);
for (const route of posts) checkPage(route, ['BlogPosting']);
console.log('Discovery OK: %d search entries, %d posts, %d works, 8 main pages.', search.length, posts.length, works.length);
