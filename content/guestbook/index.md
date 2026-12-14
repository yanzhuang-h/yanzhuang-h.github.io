---
title: 访客簿
layout: profile-page
type: guestbook
comments: false
---

<link rel="stylesheet" href="/css/guestbook-letters.css">
<link rel="stylesheet" href="/css/guestbook-visits.css?v=20261214">
<article class="profile-sheet guestbook-sheet" aria-labelledby="guestbook-title">
  <a href="/about/" class="back with-back">← 关于我</a>
  <header class="guestbook-intro">
    <h1 id="guestbook-title">访客簿</h1>
    <p class="opening">最近有什么小事，<span>让你也想留下些什么？</span></p>
    <a class="jump" href="#visit-summary">近期访客 ↓</a>
  </header>
  <div class="air-book">
    <section class="letter-desk" aria-labelledby="guestbook-letters">
      <div class="postcard-heading">
        <h2 id="guestbook-letters">寄一张明信片</h2>
        <button id="postcard-turn" type="button" aria-controls="guestbook-postcard" hidden>翻看正面 <span aria-hidden="true">↻</span></button>
      </div>
      <div id="guestbook-postcard" class="postcard">
        <div id="postcard-scenery" class="postcard-scenery" hidden>
          <div class="face-picture" data-card="lake"><p>春和景明，波澜不惊</p>
          </div>
          <div class="face-picture fruit" data-card="tangerine" hidden><img class="still" width="1983" height="793" src="/img/tangerine-sm.webp" srcset="/img/tangerine-sm.webp 1080w, /img/tangerine.webp 1983w" sizes="(max-width:680px) 92vw,(min-width:1800px) 765px,44vw" alt="小人顺着剥开的橘皮滑下来，帽子飞了，前面有一瓣橘子接着他。" loading="lazy" decoding="async">
          </div>
          <div class="face-picture fruit" data-card="berries" hidden><img class="still" width="1942" height="809" src="/img/berries-sm.webp" srcset="/img/berries-sm.webp 1080w, /img/berries.webp 1942w" sizes="(max-width:680px) 92vw,(min-width:1800px) 765px,44vw" alt="蓝莓排成一行，一颗树莓跳了起来。小人踮起脚，想用捕虫网接住它。" loading="lazy" decoding="async">
          </div>
          <div class="face-picture fruit" data-card="bookmark" hidden><img class="still" loading="lazy" alt="小人踏着红书签，顺着卷起的书页冲浪。" src="/img/bookmark.webp" width="1080" height="514">
          </div>
          <div class="moods" role="group" aria-label="为明信片选一种心情" hidden>
            <button type="button" data-mood="lake" aria-pressed="true">悠然</button>
            <button type="button" data-mood="tangerine" aria-pressed="false">雀跃</button>
            <button type="button" data-mood="berries" aria-pressed="false">好奇</button>
            <button type="button" data-mood="bookmark" aria-pressed="false">尽兴</button>
          </div>
        </div>
        <div id="postcard-writing">
          <div id="postcard-fallback">
            <div class="postage" aria-hidden="true"><span>窄门</span>
            </div>
            <p><a href="mailto:zoney_hu@163.com?subject=访客来信">用邮件写给博主 →</a></p>
          </div>
          <form id="guestbook-form" method="post" hidden>
            <fieldset>
              <legend class="letter-sr-only">写给博主的留言</legend>
              <div class="postcard-fields">
                <div class="postcard-body">
                  <div class="postage" aria-hidden="true"><span>窄门</span>
                  </div>
                  <label for="letter-message">见字如面。</label>
                  <textarea id="letter-message" name="message" rows="4" maxlength="1000" aria-label="留言正文" aria-describedby="letter-limit" placeholder="写下你想说的话…" required></textarea>
                  <small id="letter-limit" aria-label="最多 1000 字">0 / 1000</small>
                </div>
                <div class="postcard-address">
                  <label for="letter-signature">寄件人 <small>（选填）</small></label>
                  <input id="letter-signature" name="signature" type="text" maxlength="40" autocomplete="off" placeholder="你的署名">
                </div>
              </div>
              <div class="letter-trap" aria-hidden="true"><label>请留空<input type="text" name="website" tabindex="-1" autocomplete="off"></label>
              </div>
              <div class="postcard-send">
                <div><p id="letter-privacy">默认只有博主能看到。</p>
                  <label class="letter-consent"><input type="checkbox" name="allowPublic" aria-describedby="letter-privacy">我同意审核后公开留言和署名</label>
                </div>
                <button type="submit">寄出明信片 <span aria-hidden="true">→</span></button>
              </div>
            </fieldset>
            <p id="letter-status" role="status" aria-live="polite" aria-atomic="true"></p>
          </form>
        </div>
      </div>
    </section>
    <section id="visit-summary" class="journeys" aria-labelledby="visit-heading">
      <div class="section-heading">
        <h2 id="visit-heading"><span>近期访客</span></h2>
        <div class="visit-ranges" role="group" aria-label="统计时段" hidden>
          <button type="button" data-visit-days="7" aria-pressed="false">近 7 天</button>
          <button type="button" data-visit-days="30" aria-pressed="true">近 30 天</button>
        </div>
      </div>
      <div id="visit-breakdown" hidden>
        <div class="flight-top">
          <p id="visit-total"><span id="visit-period"></span> <strong id="visit-count"></strong> 次浏览</p>
          <output aria-live="off" for="visit-day-slider"><time id="visit-day-date"></time> · <b id="visit-day-count"></b> 次</output>
        </div>
        <div class="rail" title="点选或左右滑动，查看每天的浏览次数">
          <svg id="visit-landscape" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 256" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="wash" x2="0" y2="1">
                <stop stop-color="var(--sky)"></stop>
                <stop offset=".58" stop-color="var(--sky-mid)"></stop>
                <stop offset="1" stop-color="var(--sky-line)"></stop>
              </linearGradient>
              <linearGradient id="water" x2=".03" y2="1">
                <stop stop-color="var(--sea-line)"></stop><stop offset=".18" stop-color="var(--sea-mid)"></stop><stop offset="1" stop-color="var(--sea-deep)"></stop>
              </linearGradient>
              <filter id="grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency=".67" numOctaves="3" stitchTiles="stitch"></feTurbulence>
                <feColorMatrix type="saturate" values="0"></feColorMatrix>
              </filter>
            </defs>
            <rect width="560" height="194" fill="url(#wash)"></rect>
            <circle cx="128" cy="60" r="23" fill="var(--sun)"></circle>
            <rect y="194" width="560" height="62" fill="url(#water)"></rect>
            <g id="reflection" stroke-linecap="round"></g>
            <rect width="560" height="256" opacity=".26" style="mix-blend-mode:soft-light" filter="url(#grain)"></rect>
            <g id="arrival" opacity=".82" fill="var(--boat)" stroke-linecap="round">
              <path d="M110 215 Q125 217 146 214.5 L141 218.6 117 219 Z"></path>
              <path d="M128 215V191 L128 189 M129 191l12 21H130 Z M126 196l-11 17 11-.8Z" fill="var(--sail)" stroke="var(--boat)" stroke-width=".6"></path>
              <path d="M116 221h27m-20 3h10m-6 3h5" stroke="var(--boat)" opacity=".52" stroke-width=".8"></path>
            </g>
            <g id="visit-dots"></g>
            <g id="visit-marker">
              <path id="guide-line" d="M0 8V187" stroke="var(--guide)" stroke-opacity=".52" stroke-width="1" stroke-dasharray="2 5"></path>
              <path d="M-5 256 0 246 5 256Z" fill="var(--card)"></path>
            </g>
          </svg>
          <input id="visit-day-slider" aria-describedby="flight-hint" type="range" min="0" max="0" value="0" step="1" aria-label="左右滑动或用方向键逐日查看浏览次数">
        </div>
        <div class="axis-row">
          <div id="visit-axis" aria-hidden="true">
          </div><span id="flight-hint">一鸟一日，滑动查看</span>
        </div>
      </div>
      <div class="slip">
        <div id="visit-geography" hidden>
          <div class="imprint-head"><span id="visit-region-note"></span>
            <div class="stamp-controls">
              <button type="button" id="prev-ink" aria-label="上一组地区邮戳" aria-controls="ink-row">←</button>
              <span id="ink-page"></span>
              <button type="button" id="next-ink" aria-label="下一组地区邮戳" aria-controls="ink-row">→</button>
            </div>
          </div>
          <div id="ink-row" role="list" aria-live="polite" aria-atomic="true">
          </div>
          <div class="enlarger" hidden>
            <button id="put-back" type="button" aria-label="收起放大的邮戳"></button>
            <div class="legend"><strong id="scene-name"></strong><span id="scene-count"></span><button class="leaf-link" type="button" id="all-stamps">← 返回邮戳</button>
            </div>
          </div>
        </div>
        <div class="visit-tools">
          <details id="visit-daily" hidden name="guestbook-endnotes"><summary>浏览明细<i aria-hidden="true"></i></summary>
            <div class="leaf-body">
              <div class="leaf-head">
                <div class="note-tabs" role="group" aria-label="浏览明细分组">
                  <button type="button" id="by-date" aria-pressed="true" aria-controls="date-sheet">逐日</button>
                  <button type="button" id="by-area" aria-pressed="false" aria-controls="area-sheet">地区</button>
                </div>
                <div id="date-pages" class="stamp-controls">
                  <button type="button" id="days-back" aria-label="更早的日期">←</button>
                  <span id="week-num"></span>
                  <button type="button" id="days-next" aria-label="更近的日期">→</button>
                </div>
                <div id="area-pages" class="stamp-controls" hidden>
                  <button type="button" id="area-back" aria-label="上一页地区明细">←</button>
                  <span id="area-num"></span>
                  <button type="button" id="area-next" aria-label="下一页地区明细">→</button>
                </div><span id="area-range" hidden></span>
              </div>
              <div id="date-sheet">
                <div id="date-strip" role="group" aria-label="按日期查看浏览次数">
                </div>
                <div class="key"><span id="date-span"></span><span>北京时间</span>
                </div>
              </div>
              <div id="area-sheet" hidden role="region" aria-label="各网络出口地区浏览次数">
                <div id="area-list" role="list">
                </div><table class="visit-table letter-sr-only" id="region-table"><thead><tr><th scope="col">网络出口地区</th><th scope="col">浏览次数</th></tr></thead><tbody id="visit-localities"></tbody></table>
              </div>
              <p id="notes-on-data" class="letter-sr-only"></p>
              <table class="visit-table letter-sr-only"><thead><tr><th scope="col">日期</th><th scope="col">浏览次数</th></tr></thead><tbody id="visit-rows"></tbody></table>
            </div>
          </details>
          <details id="visit-preferences" name="guestbook-endnotes">
            <summary>统计偏好<i aria-hidden="true"></i></summary>
            <div class="leaf-body"><p class="pref-title">匿名浏览统计</p>
              <label>不计入此浏览器的访问<input id="exclude-visits" type="checkbox" aria-describedby="visit-preference-status" disabled role="switch"></label>
              <p class="quiet" id="visit-preference-status" role="status"></p>
            </div>
          </details>
        </div>
      </div>
      <div class="visit-update">
        <span id="visit-feedback" role="status"></span>
        <button id="visit-retry" type="button" hidden>刷新</button>
      </div>
      <noscript>开启 JavaScript 后可查看近期浏览记录。</noscript>
    </section>
  </div>
  <div class="below-book"><p class="letter-alternatives">也可以<a href="mailto:zoney_hu@163.com?subject=访客来信">写邮件</a>，或在<a href="https://v.douyin.com/9YUitwHwPFQ/" data-app-profile="douyin">抖音</a>、<a href="https://xhslink.cn/o/9QaJvofksv" data-app-profile="xiaohongshu">小红书</a>私信我。</p>
  </div>
  <section id="public-letters" class="section" aria-labelledby="public-letters-heading" hidden>
    <h2 id="public-letters-heading">公开留言</h2>
    <ol id="public-letters-list"></ol>
  </section>
</article>

<script id="visit-snapshot" type="application/json">{}</script>
<script defer src="/js/guestbook.js?v=20261214"></script>
<script defer src="/js/guestbook-letters.js"></script>
<script defer src="/js/author.js"></script>
