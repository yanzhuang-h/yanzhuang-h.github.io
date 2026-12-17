'use strict';

// Run locally after a build. Cards are plain static JPEGs in production.
// Only rendered, public HTML can supply a title. No page scripts or network.
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const { unescapeHTML } = require('hexo-util');
const { cardFor } = require('../lib/share-cards.cjs');
const root = path.resolve(__dirname, '../public');
const images = path.resolve(__dirname, '../../content/img');
const dest = path.join(images, 'share');
const selection = new Set(process.argv.slice(2));

// Keep terms together in the narrow column without changing the public title.
const wrapBefore = {
  'post-55017': ['IPython', '和 Jupyter'],
  'post-15298': ['反转链表'],
  'post-63918': ['反转、', '与右旋'],
  'post-7501': ['三数之和', '与四数之和'],
  'post-40695': ['最短子数组', '与螺旋矩阵'],
  'post-56643': ['移除元素'],
};

const template = [
  '<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><style>',
  '*{box-sizing:border-box}body{margin:0;background:#faf8f1;color:#192e2d;font-family:Georgia,"Songti SC","SimSun",serif}',
  'header{position:absolute;inset:43px 64px auto;display:flex;align-items:center;gap:17px;font-size:34px}',
  'i{width:26px;height:32px;border:3px solid #22554f;border-bottom:0;border-right-width:7px}',
  'small{margin-left:auto;font:24px/1.5 "Microsoft YaHei",sans-serif;letter-spacing:2px;color:#984429}',
  'main{position:absolute;inset:122px 64px 70px;display:flex;flex-direction:column;justify-content:center}',
  'h1{margin:0;max-width:530px;font-size:78px;font-weight:500;line-height:1.28;text-wrap:balance;overflow-wrap:anywhere}',
  'p{margin:15px 0 0;font-size:34px;letter-spacing:1px;color:#415655}p:empty{display:none}',
  'img{position:absolute;right:42px;top:127px;width:536px;height:394px;object-fit:contain;mix-blend-mode:multiply;filter:brightness(1.1)}',
  'footer{position:absolute;bottom:40px;left:64px;right:64px;display:flex;justify-content:space-between;font-size:27px;color:#3c5753}',
  'footer span{letter-spacing:5px}footer b{font-weight:400;letter-spacing:1px}',
  '.wide main{bottom:auto;top:124px;flex-direction:row;align-items:baseline;gap:32px;justify-content:flex-start}',
  '.wide h1{max-width:100%;font-size:73px}.wide p{font-size:33px;margin:0}',
  '.wide img{width:805px;height:335px;right:64px;top:213px}',
  '.lake main{top:130px}.lake img{width:1200px;height:400px;top:223px;right:0;filter:brightness(1.055);mask-image:linear-gradient(transparent,#000 20%)}',
  '.lake footer{display:none}',
  '.door img{height:450px;top:95px;right:24px;filter:none}',
  '.episode img{width:530px;right:64px;filter:none;mix-blend-mode:normal}',
  '</style><body><header><i></i>La Porte Étroite<small></small></header>',
  '<main><h1></h1><p></p></main><img alt=""><footer><span>呼庄严</span><b>huzhuangyan.com</b></footer></body></html>',
].join('\n');

async function run() {
  const browser = await chromium.launch({ channel: process.env.CARD_BROWSER || 'msedge' });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.setContent(template);
    fs.mkdirSync(dest, { recursive: true });
    let count = 0;
    for (const file of fs.readdirSync(root, { recursive: true }).sort()) {
      if (!file.endsWith('.html')) continue;
      const key = file.replaceAll('\\', '/').replace(/(^|\/)index\.html$/, '$1');
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      const title = unescapeHTML(source.match(/<meta property="og:title" content="([^"]*)"/)?.[1] || '');
      const card = cardFor(key, title);
      if (!card || (selection.size && !selection.has(card.id))) continue;
      for (const word of wrapBefore[card.id] || []) card.heading = card.heading.replace(word, '\n' + word);
      const artwork = fs.readFileSync(path.join(images, card.art + '.webp'), 'base64');
      await page.evaluate(async ({ card, artwork }) => {
        const { art, section, heading, subtitle } = card;
        document.body.className = art === 'kite-lake-small' ? 'wide lake' : art === 'paper-door' ? 'door'
          : art.startsWith('at/') ? 'episode' : art === 'bookmark' ? '' : 'wide';
        const title = document.querySelector('h1');
        title.style.fontSize = '';
        title.style.whiteSpace = heading.includes('\n') ? 'pre' : '';
        title.textContent = heading;
        document.querySelector('small').textContent = section;
        document.querySelector('p').textContent = subtitle || '';
        const img = document.querySelector('img');
        img.src = 'data:image/webp;base64,' + artwork;
        await img.decode();
        await document.fonts.ready;
        const wide = document.body.classList.contains('wide');
        const limit = wide ? 100 : 315;
        let size = parseInt(getComputedStyle(title).fontSize, 10);
        const tooBig = () => title.offsetHeight > limit || title.scrollWidth > title.clientWidth + 1;
        while (tooBig() && size > 40) title.style.fontSize = (size -= 2) + 'px';
        if (!heading || tooBig()) throw Error('Review cover title: ' + heading);
      }, { card, artwork });
      await page.screenshot({ path: path.join(dest, card.id + '.jpg'), type: 'jpeg', quality: 91 });
      count++;
    }
    if (!count || (selection.size && count !== selection.size)) throw Error('Check requested IDs and build the site first.');
    console.log('Rendered %d local share cards.', count);
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
