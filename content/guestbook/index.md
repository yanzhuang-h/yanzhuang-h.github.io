---
title: 访客簿
layout: profile-page
type: guestbook
comments: false
---

<link rel="stylesheet" href="/css/guestbook-letters.css">
<link rel="stylesheet" href="/css/guestbook-visits.css">
<article class="profile-sheet guestbook-sheet" aria-labelledby="guestbook-title">
<a href="/about/" class="back with-back">← 关于我</a>
<header class="guestbook-intro">
<h1 id="guestbook-title">访客簿</h1>
<p class="opening">最近有什么小事，让你也想留下些什么？</p>
</header>
<section class="letter-desk" aria-labelledby="guestbook-letters">
  <div class="postcard-heading">
    <h2 id="guestbook-letters">寄一张明信片</h2>
    <button id="postcard-turn" type="button" aria-controls="guestbook-postcard" hidden>翻看山景 <span aria-hidden="true">↻</span></button>
  </div>
  <div id="guestbook-postcard" class="postcard">
  <div id="postcard-scenery" class="postcard-scenery" hidden>
    <p>春和景明，波澜不惊</p>
  </div>
  <div id="postcard-writing">
  <div id="postcard-fallback">
    <div class="postage" aria-hidden="true"><span>窄门</span></div>
    <p><a href="mailto:zoney_hu@163.com?subject=访客来信">用邮件写给博主 →</a></p>
  </div>
  <form id="guestbook-form" method="post" hidden>
    <fieldset>
      <legend class="letter-sr-only">写给博主的留言</legend>
      <div class="postcard-fields">
        <div class="postcard-body">
          <label for="letter-message">见字如面。</label>
          <textarea id="letter-message" name="message" rows="4" maxlength="1000" aria-label="留言正文" aria-describedby="letter-limit" placeholder="写下你想说的话…" required></textarea>
          <small id="letter-limit">最多 1000 字</small>
        </div>
        <div class="postcard-address">
          <div class="postage" aria-hidden="true"><span>窄门</span></div>
          <div class="postcard-recipient"><small>收件人</small><span>博主</span></div>
          <label for="letter-signature">寄件人 <small>（选填）</small></label>
          <input id="letter-signature" name="signature" type="text" maxlength="40" autocomplete="off" placeholder="你的署名">
        </div>
      </div>
      <div class="letter-trap" aria-hidden="true"><label>请留空<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
      <div class="postcard-send">
        <div><p id="letter-privacy">默认只有博主能看到。</p>
        <label class="letter-consent"><input type="checkbox" name="allowPublic" aria-describedby="letter-privacy">我同意审核后公开留言和署名</label></div>
        <button type="submit">寄出明信片 <span aria-hidden="true">→</span></button>
      </div>
    </fieldset>
    <p id="letter-status" role="status" aria-live="polite" aria-atomic="true"></p>
  </form>
  </div>
  </div>
  <p class="letter-alternatives">也可以<a href="mailto:zoney_hu@163.com?subject=访客来信">写邮件</a>，或在<a href="https://v.douyin.com/9YUitwHwPFQ/" data-app-profile="douyin">抖音</a>、<a href="https://xhslink.cn/o/9QaJvofksv" data-app-profile="xiaohongshu">小红书</a>私信我。</p>
</section>
<section id="public-letters" class="section" aria-labelledby="public-letters-heading" hidden>
  <h2 id="public-letters-heading">公开留言</h2>
  <ol id="public-letters-list"></ol>
</section>
<section id="visit-summary" class="section" aria-labelledby="visit-heading">
  <div class="section-heading">
    <h2 id="visit-heading">近期来访</h2>
    <div class="visit-ranges" role="group" aria-label="统计时段" hidden>
      <button type="button" data-visit-days="7" aria-pressed="false">近 7 天</button>
      <button type="button" data-visit-days="30" aria-pressed="true">近 30 天</button>
    </div>
  </div>
  <p id="visit-feedback" class="quiet" role="status"></p>
  <button id="visit-retry" type="button" hidden>重新读取</button>
  <div id="visit-breakdown" hidden>
    <div class="visit-atlas">
      <figure class="visit-stamp" aria-labelledby="visit-stamp-title">
        <div class="visit-print-paper">
          <svg id="visit-landscape" viewBox="0 0 560 264" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="visit-sky" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#c7d9cc"/><stop offset="1" stop-color="#f8e9c6"/></linearGradient>
              <linearGradient id="visit-slope" x2=".25" y2="1"><stop stop-color="#588c96"/><stop offset=".5" stop-color="#306978"/><stop offset="1" stop-color="#123e51"/></linearGradient>
              <pattern id="visit-sky-lines" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1H4" stroke="#516958" stroke-opacity=".15" stroke-width=".65"/></pattern>
              <pattern id="visit-sun-lines" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1H4" stroke="#f2d3a4" stroke-width="1"/></pattern>
              <clipPath id="visit-land-cut"><path id="visit-mountain-shape"/></clipPath>
            </defs>
            <rect width="560" height="264" fill="url(#visit-sky)"/>
            <rect width="560" height="264" fill="url(#visit-sky-lines)"/>
            <circle cx="427" cy="66" r="31" fill="#c8764c"/>
            <circle cx="427" cy="66" r="31" fill="url(#visit-sun-lines)"/>
            <g clip-path="url(#visit-land-cut)">
              <rect width="560" height="264" fill="url(#visit-slope)"/>
              <g id="visit-engraving" fill="none" stroke="#c6d8bc" stroke-opacity=".78" stroke-width=".9"></g>
            </g>
            <path id="visit-ridgeline" fill="none" stroke="#284f58" stroke-width="1.8"/>
            <g id="visit-marker">
              <path d="M0 4V264" stroke="#f8eccb" stroke-width="1.5" stroke-dasharray="2 4"/>
              <circle r="5.2" fill="#a94f36" stroke="#fff0ca" stroke-width="2.6"/>
            </g>
            <g id="visit-postmark" transform="translate(427 66) rotate(-9)" visibility="hidden">
              <g fill="none" stroke="currentColor" stroke-width="1.6">
                <circle r="39"/><circle r="35"/>
                <path d="M38 -12q12 -5 23 0t23 0t23 0 M40 -4q12 -5 23 0t23 0t23 0 M40 4q12 -5 23 0t23 0t23 0"/>
              </g>
              <text id="visit-postmark-code" text-anchor="middle" y="9"></text>
            </g>
          </svg>
        </div>
        <figcaption class="visit-stamp-band">
          <div class="visit-imprint">
            <span id="visit-stamp-title">来访山色</span>
            <span id="visit-total"><span id="visit-period"></span> · <strong id="visit-count"></strong> 次浏览</span>
          </div>
          <div id="visit-geography" class="visit-postmark-picker" hidden>
            <label for="visit-region-select">换一枚邮戳</label>
            <select id="visit-region-select" aria-describedby="visit-region-note"></select>
          </div>
        </figcaption>
      </figure>
      <div class="visit-reader">
        <div class="visit-reading" aria-hidden="true"><time id="visit-day-date"></time><strong id="visit-day-count"></strong><span>次浏览</span></div>
        <label for="visit-day-slider">沿山脊选一天</label>
        <input id="visit-day-slider" type="range" min="0" max="0" value="0" step="1">
        <div id="visit-axis" aria-hidden="true"></div>
        <p id="visit-since"></p>
        <p id="visit-region-note" hidden></p>
      </div>
    </div>
  </div>
  <div class="visit-tools">
    <details id="visit-daily" hidden><summary>逐日明细</summary>
      <table class="visit-table"><thead><tr><th scope="col">日期</th><th scope="col">浏览次数</th></tr></thead><tbody id="visit-rows"></tbody></table>
    </details>
    <details id="visit-preferences">
      <summary>统计偏好</summary>
      <label><input id="exclude-visits" type="checkbox" aria-describedby="visit-preference-status" disabled>不计入此浏览器的访问</label>
      <p class="quiet" id="visit-preference-status" role="status"></p>
    </details>
  </div>
</section>
</article>

<script defer src="/js/guestbook.js"></script>
<script defer src="/js/guestbook-letters.js"></script>
