'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { stripHTML, unescapeHTML, escapeHTML } = require('hexo-util');
const { writingGenres } = require('../lib/writing-genres.cjs');
const { renderUpdatesFeed } = require('../lib/updates-feed.cjs');
const { projects } = require('../lib/featured-projects.json');
const catalogueTitles = require('../lib/catalogue-titles.cjs');

// The original Hexo welcome and image-test pages remain reachable at their old URLs.
const utilityPosts = new Set(['posts/16107.html', 'posts/63534.html']);
const openingEssay = 'posts/84e116002afa105a.html';
const openingQuote = '而现在，如果要用一些文字来铺垫我往后的整个叙事，';
const emphasis = '那我愿意用这一篇。';
const openingManuscript = 'manuscripts/my-personal-website/';
const sketchNote = 'posts/29078.html';
const featuredPaths = [openingEssay, sketchNote, 'posts/26966.html', 'posts/55839.html'];

const isPublic = item => item.published !== false && item.publish !== false && item.draft !== true;
const isPublicArticle = post => isPublic(post) && /^_posts[\\/]/.test(post.source)
  && !utilityPosts.has(post.path.replace(/^\/+/, ''));
const workURL = page => page.path.replace(/^\/+/, '').replace(/\/index\.html$/, '/');
// Atom needs a publication time. Search covers the full public catalogue.
const additions = projects.filter(project => isPublic(project) && project.listedAt).map(project => ({
  ...project, date: project.listedAt.slice(0, 7).replace('-', '.') + ' 收录'
}));
const catalogueWorks = additions.map(project => ({
  path: 'works/#' + project.id, date: new Date(project.listedAt),
  title: project.title, description: project.description
}));

function searchableProjects(config) {
  const mountain = (config.editorial_works ?? [config.editorial_featured_work])
    .find(work => work?.fold_image && isPublic(work));
  return projects.filter(isPublic).map(project => {
    const labels = new Set([project.kind, project.name, project.description, project.headline]);
    // Index only the repository name, never external URLs or their query strings.
    for (const [, url] of project.links) {
      const repo = url.match(/^https:\/\/github\.com\/[^/]+\/([^/?#]+)\/?$/i);
      if (repo && repo[1].toLowerCase() !== project.title.toLowerCase()) labels.add(repo[1]);
    }
    if (project.id === 'site') {
      labels.add(mountain?.caption).add(mountain?.title).add(mountain?.description);
      labels.add(project.name.normalize('NFD').replace(/\p{M}/gu, ''));
    }
    labels.delete(project.title);
    return {
      title: project.title, path: 'works/' + project.id + '/',
      content: [...labels].filter(Boolean).join(' · ')
    };
  });
}

function publishedWorks(locals) {
  return locals.pages.toArray().filter(page => page.type === 'work' && isPublic(page)
    && /^works\/[^/]+\/index\.md$/i.test(page.source.replaceAll('\\', '/')));
}

// Start from the public shelves, never from the filesystem or the draft pool.
function siteMap(config, paths) {
  const locations = new Set(paths.map(path => new URL(path, config.url).href));
  const xml = [...locations].sort().map(url =>
    '  <url><loc>' + escapeHTML(url).replaceAll('&#x2F;', '/') + '</loc></url>').join('\n');
  return [
    { path: 'robots.txt', data: 'Sitemap: ' + new URL('/sitemap.xml', config.url).href + '\n' },
    { path: 'sitemap.xml', data: '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + xml + '\n</urlset>\n' },
  ];
}

// The newest public episode supplies both shelves. Its own page keeps the full series.
function seriesFeature(page) {
  const latest = page.episodes[0];
  const url = workURL(page);
  return {
    id: url.split('/')[1], url, art: latest.artwork, alt: latest.alt,
    kind: '视频 · 正序解说', date: latest.premiered.slice(0, 7).replace('-', '.'),
    title: page.series, name: page.original, description: page.description,
    headline: page.series, hint: '正序解说 · ' + latest.number,
    links: [['进入系列', url], ['抖音观看 ' + latest.number, latest.watch]]
  };
}

function firstParagraph(html) {
  const match = String(html || '').match(/<p\b[^>]*>([\s\S]*?)<\/p>/i);
  if (!match) return '';
  const text = unescapeHTML(stripHTML(match[1])).replace(/\s+/g, ' ').trim();
  const characters = Array.from(text);
  return characters.length > 78 ? characters.slice(0, 76).join('') + '…' : text;
}

function byYear(notes) {
  const years = new Map();
  for (const note of notes) {
    if (!years.has(note.year)) years.set(note.year, []);
    years.get(note.year).push(note);
  }
  return Array.from(years, ([year, posts]) => ({ year, posts }));
}

function relatedTopics(notes, tags) {
  const ids = new Set(notes.map(note => note.id));
  const topics = tags.map(tag => {
    const posts = tag.posts.map(post => post._id).sort();
    const selected = tag.posts.filter(post => ids.has(post._id)).sort('-date');
    return { name: tag.name, url: tag.path, posts, count: selected.length, latest: selected.first() };
  }).filter(topic => topic.count);
  // These two tags originally annotated every chapter of the same Python series.
  const python = topics.find(topic => topic.name === 'python');
  const analysis = topics.find(topic => topic.name === '数据分析');
  if (python && analysis && python.posts.length === analysis.posts.length
    && python.posts.every((id, i) => id === analysis.posts[i])) {
    analysis.name = 'Python 数据分析';
    topics.splice(topics.indexOf(python), 1);
  }
  return topics.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
}

hexo.extend.helper.register('entryLabel', post => catalogueTitles[post.path.replace(/^\/+/, '')] || [post.title]);
hexo.extend.helper.register('readingShelves', (type, site) => {
  const posts = site.posts.filter(post => post.published !== false && post.publish !== false && !post.draft
    && !utilityPosts.has(post.path.replace(/^\/+/, ''))).toArray();
  return relatedTopics(posts.map(post => ({id: post._id})), (type === 'tags' ? site.tags : site.categories).toArray());
});

hexo.extend.filter.register('after_init', function () {
  for (const name of ['editorial-pages.pug', 'profile-page.pug', 'subject-index.pug', 'series.pug']) {
    const template = fs.readFileSync(path.join(this.base_dir, 'layout', name), 'utf8');
    this.theme.setView(name, template);
  }

  // Post bylines and the category index link to the same catalogue as the genre navigation.
  const genreSlugs = Object.fromEntries(writingGenres.map(({ name, slug }) => [name, slug]));
  Object.assign(this.config.category_map, genreSlugs);
  const generateCategories = this.extend.generator.get('category');
  this.extend.generator.register('category', function (locals) {
    const categories = locals.categories.filter(category => !Object.hasOwn(genreSlugs, category.name));
    return generateCategories.call(this, { ...locals, categories });
  });
  // Reuse Hexo's original pagination, titles and URLs; replace only the page layout.
  for (const name of ['tag', 'category', 'archive']) {
    const generate = this.extend.generator.get(name);
    this.extend.generator.register(name, async function (locals) {
      const pages = await generate.call(this, locals);
      return (pages || []).map(entry => ({ ...entry, layout: 'subject-index' }));
    });
  }

  // Limit page search to the public work catalogue.
  const search = this.extend.generator.get('xml');
  if (search && this.config.search?.field === 'post') this.extend.generator.register('xml', function (locals) {
    const pages = publishedWorks(locals).map(page => ({
      title: page.title, path: workURL(page),
      content: [page.description, page.original, page.content, ...(page.episodes || []).filter(isPublic).map(episode =>
        [episode.number, episode.original, episode.title, episode.intro].join(' '))].filter(Boolean).join('\n')
    }));
    const config = { ...this.config, search: { ...this.config.search, field: 'all' } };
    const posts = locals.posts.filter(isPublicArticle);
    return search.call({config}, { posts, pages: [...pages, ...searchableProjects(config)] });
  });

  // Reuse the configured Hexo index generator for every legacy pagination route.
  const generateIndex = this.extend.generator.get('index');
  this.extend.generator.register('index', async function (locals) {
    const existing = await generateIndex.call(this, locals);
    const posts = locals.posts.sort('-date').toArray().filter(isPublicArticle);
    const notes = [];
    for (const post of posts) {
      const url = post.path.replace(/^\/+/, '');
      const [shortTitle, series] = catalogueTitles[url] || [post.title];
      const quote = url === openingEssay && post.content?.includes(openingQuote + emphasis);
      const date = post.date.clone();
      if (this.config.timezone) date.tz(this.config.timezone);
      notes.push({
        id: post._id, title: post.title, hasSketch: url === sketchNote, shortTitle, series, url, iso: date.format('YYYY-MM-DD'), year: date.format('YYYY'),
        shortDate: date.format('MM.DD'),
        excerpt: quote ? openingQuote : firstParagraph(post.content),
        emphasis: quote ? emphasis : '',
        categories: post.categories.map(category => category.name),
      });
    }

    const selected = featuredPaths.map(url => notes.find(post => post.url === url)).filter(Boolean).slice(0, 3);
    // Only offer a shortcut for a manuscript linked from the published article.
    const essay = posts.find(post => post.path.replace(/^\/+/, '') === openingEssay);
    if (selected[0]?.url === openingEssay && essay?.content.includes('href="/' + openingManuscript + '"')
      && locals.pages.toArray().some(page => page.path === openingManuscript + 'index.html' && isPublic(page))) {
      selected[0].manuscript = openingManuscript;
    }
    for (const note of notes) {
      if (selected.length >= 3) break;
      if (!selected.includes(note)) selected.push(note);
    }
    const genres = writingGenres
      .map(genre => ({ ...genre, notes: notes.filter(note => note.categories.includes(genre.name)) }))
      .filter(genre => genre.notes.length);
    const catalogues = [{ name: '全部', slug: '', notes }, ...genres];
    const genreLinks = catalogues.map(({ name, slug }) => ({ name, url: slug ? 'language/' + slug + '/' : 'language/' }));

    // Only work pages deliberately placed in this site's public source join the catalogue.
    const publicWorks = publishedWorks(locals);
    const series = publicWorks.filter(page => page.layout === 'series' && page.episodes?.length).map(seriesFeature);
    const featured = new Set(series.map(entry => entry.url));
    const indexedWorks = publicWorks.filter(page => !featured.has(workURL(page))).map(page => ({
        title: page.title || page.source.replaceAll('\\', '/').split('/')[1],
        url: workURL(page),
        description: typeof page.description === 'string' ? page.description : '',
      }))
      .sort((left, right) => left.title.localeCompare(right.title, 'zh-CN', { numeric: true }));
    const curated = (this.config.editorial_works ?? [this.config.editorial_featured_work])
      .filter(work => work?.url && work.title && isPublic(work));
    const curatedPaths = new Set(curated.map(work => this.route.format(work.url.split('#')[0])));
    const works = [...curated, ...indexedWorks.filter(work => !curatedPaths.has(this.route.format(work.url)))];

    const mountain = works.find(work => work.fold_image);
    const media = (mountain?.links || []).filter(link => link.url.startsWith('https://'))
      .map(link => [link.label, link.url]);
    const gallery = projects.filter(project => isPublic(project) && !project.listedAt).map(project => project.id === 'site' && mountain
      ? { ...project, mountain, headline: mountain.title, hint: mountain.action, links: [...project.links, ...media] }
      : project);
    const page = { aside: false, top_img: false, comments: false };
    // Fragments still lead to the gallery. A crawler needs a distinct HTML
    // document for each card. Series already have their own page.
    const workPages = [...additions, ...gallery].map(project => {
      const path = 'works/' + project.id + '/index.html';
      if (publicWorks.some(work => this.route.format(workURL(work)) === path)) {
        throw new Error('Duplicate work permalink: ' + path);
      }
      return {
        path, layout: 'editorial-pages',
        data: { ...page, title: project.title, description: project.description, type: 'editorial-works',
          singleWork: project, gallery: [project], works: [] },
      };
    });
    return [
      ...workPages,
      ...siteMap(this.config, [
        '/', '/works/', ...genreLinks.map(genre => genre.url), ...notes.map(note => note.url),
        ...workPages.map(entry => entry.path.replace(/index\.html$/, '')), ...publicWorks.map(workURL),
        ...locals.pages.toArray().filter(item => isPublic(item) &&
          /^(about|evolution|guestbook|resume|subscribe|tags)\/index\.md$/.test(item.source.replaceAll('\\', '/'))).map(workURL),
      ]),
      ...existing.filter(entry => this.route.format(entry.path) !== 'index.html'),
      { path: 'atom.xml', data: renderUpdatesFeed(this.config, [...posts, ...publicWorks, ...catalogueWorks], firstParagraph) },
      {
        path: 'index.html', layout: 'editorial-pages',
        data: { ...page, __index: true, current: 1, layout: 'home', type: 'editorial-home', selected,
          gallery: [...gallery, ...series, ...additions] },
      },
      ...catalogues.map(({ name, slug, notes: articles }, i) => ({
        path: genreLinks[i].url + 'index.html', layout: 'editorial-pages',
        data: { ...page, title: slug ? name : '文字', type: 'editorial-language', count: articles.length,
          years: byYear(articles), genreLinks, currentGenre: name,
          topics: relatedTopics(articles, locals.tags.toArray()) },
      })),
      {
        path: 'works/index.html', layout: 'editorial-pages',
        data: { ...page, title: '作品', type: 'editorial-works', gallery: [...series, ...additions, ...gallery], works: works.filter(work => work !== mountain) },
      },
    ];
  });
});

hexo.extend.filter.register('_after_html_render', (html, { page }) => {
  if (page?.layout === 'series') return html.replace(/<h1 class="title-seo">[^<]*<\/h1>/, '');
  if (page?.type !== 'editorial-works') return html;
  return html.replace(/<h1 class="title-seo">[^<]*<\/h1>/, '');
});
