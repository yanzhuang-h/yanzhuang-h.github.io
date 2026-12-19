(() => {
  const panel = document.getElementById('visit-summary');
  const endpoint = document.querySelector('meta[name="visit-endpoint"]')?.content.trim();
  if (!panel || !endpoint) return;
  const service = new URL(endpoint.replace(/\/+$/, '') + '/summary', location.href);
  const loopback = hostname => ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  const production = ['https://huzhuangyan.com', 'https://www.huzhuangyan.com'].includes(location.origin);
  if (!production && !loopback(location.hostname)) return;
  const snapshotOnly = !production && !loopback(service.hostname);

  const find = id => document.getElementById(id);
  const buttons = panel.querySelectorAll('[data-visit-days]');
  const numbers = new Intl.NumberFormat('zh-CN');
  const names = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames('zh-CN', {type: 'region'}) : null;
  const labels = {TW: '中国台湾', unknown: '未知', other: '其他'};
  const isDate = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value);
  const isCount = value => Number.isSafeInteger(value) && value >= 0;
  const breakdown = find('visit-breakdown');
  const feedback = find('visit-feedback');
  const retry = find('visit-retry');
  let selectedPeriod = 30;
  let currentRequest;
  const art = find('visit-landscape');
  const slider = find('visit-day-slider');
// Draw in a 100 × 100 space. Each pen drawing has its own ink and outline.
const motifs = {
  US:['自由女神像','navy','round',-5,`
    <path d="M14 57h72M19 54V42h6v12m4 0V39h5v15m35 0V35l2-5 2 5v19m3 0V43h5v11" opacity=".68"/>
    <path d="M37 57v-4h4l1-4h21l1 4h4v4m-27-4h22M45 49l1-16-7-13-2-1-1-7m4 1 1 5 9 9m4 1-2-4v-4h6v5l-1 3 5 5 3-1-3 11 1 6m-7-13-8 9m12-5-5 7"/>
    <path fill="currentColor" stroke="none" d="M34 12q-2-4 4-9-1 4 2 6l-2 3Zm16 8-6-3 7 1-2-6 5 5 1-7 1 7 5-5-2 6 7-1-6 4Zm-3 11 8-4 4 4-14 14Zm14 4 6-3-2 10-6 1Z"/>
    <path d="M34 13h6m-5 3h5M23 31h6m-3-3v6m49-12h-7m3-3v6M40 58h24" />
  `],
  TW:['台北 101','rust','square',3,`
   <path d="M8 57h84M9 51l13-11 8 6 6-4 8 6m13-4 11-11 8 7 5-4 10 8M9 54h15m52-3h15M17 34h15l4-2m30-10h18m-9 4h13M33 19h3l3-2 3 2"/>
   <circle cx="23" cy="23" r="6" fill="currentColor" stroke="none"/>
   <path d="M43 57l2-10h11l2 10M50.5 7v9m-2 2v-4h4v4M40 57v-7h-6v7m28 0V45h5v12m5 0v-9h5v9M16 52v-6h4v6"/>
   ${[19,24,29,34,39,44].map((y,i)=>{const c=4+i*.68;return '<path d="M'+(50.5-c)+' '+y+'h'+(c*2)+'l-1.7 4h-'+(c*2-3.4)+'Z"/>'}).join('')}
   <path d="M50.5 20v25M28 52v5m54-10v10" stroke-width="1.2"/>
  `],
  JP:['富士山','pine','round',-3,`
    <circle cx="63" cy="29" r="11" fill="currentColor" stroke="none"/>
    <path d="M12 54Q30 49 43 30h10q13 17 35 24M14 56h72M18 60h17m10 0h20m3 0h13M19 29h14m-7-4h15m31 13h9M28 40h-9"/>
    <path d="M30 44l10-5-2 5 10-7-1 6 6-5 9 3M30 53l12-8m-5 8 8-7m8-3 9 9M49 46l-3 7"/>
  `],
  HK:['维港帆影','teal','arch',-4,`
    <path d="M12 55h76M14 51V39h8v12m4 0V26l3-4 3 4v25m35 0V31l12 8v12M68 33l11 16m-10 0 9-11M83 49V33M51 13v40M36 53q16 3 29-1l-4 6H41Z"/>
    <path d="M46 18Q27 36 36 48l12 2Zm9 5q11 8 8 23l-8 3Z" fill="currentColor" stroke="none"/>
    <path d="M38 37l11-2m-14 8 13-2m7-8 8 2m-8 4 9 2" stroke="var(--card)" stroke-width="1.1"/>
  `],
  GB:['大本钟','umber','arch',4,`
    <path d="M12 56h76M18 53V39h39v15M24 39v-5h5v5m8 0v-5h5v5M55 56V27l8-16 8 16v29M53 29h20M55 42h16m-16-17h16M63 7v8M15 30h15m4-8h15m-26 22v8m6-8v8m6-8v8m6-8v8m6-8v8m13-6v7m6-7v7M75 45h8v9"/>
    <circle cx="63" cy="35" r="5"/><path d="M63 32v3l3 1"/>
  `],
  KR:['景福宫','navy','square',-3,`
    <path d="M10 56h80M15 52h70M22 51V40m8 0v11m11-10v10m18-10v10m11 0V40m8 0v11M50 13v6m-13 2h26M19 27q25-2 31-9 6 7 31 9l-7 4H26Zm9 8v-4m44 4v-4M12 37q16 1 22-4h32q6 5 22 4l-6 4H18Z"/>
    <path fill="currentColor" d="M46 51v-5a4 4 0 0 1 8 0v5M34 42v9m32-9v9"/>
    <path d="M9 45l9-11m60-4 6-7 7 9M21 18h11M70 17h12"/>
  `],
  CN:['长城','rust','round',-4,`
    <path d="M12 51l16-16 10 6m19-9 10-9 19 21M13 57h74M26 57l4-17h17l4 17M29 40v-6h4v3h4v-3h4v3h4v-3h3v6m-13 16v-6a3 3 0 0 1 6 0v6M48 46l15-10h11l-19 21m-2-7 10-9m1-5-1-8h11v8M16 47l13-6m-10 11 9-5M29 24h10m-2-5h16"/>
  `],
  FR:['埃菲尔铁塔','navy','round',4,`
    <path d="M14 57h72M50 10v12m-2 0h4q3 26 18 35h-8Q50 38 38 57h-8q15-9 18-35ZM39 43h22m-23 4h24M45 33h10m-7 3 5 6m-1-6-5 6M17 48h16m-9-19h12m30-5h7"/>
  `],
  SG:['滨海湾','teal','arch',-4,`
    <path d="M11 57h78M23 31q28 0 55-5l-5 6q-28 4-50 3Zm4 23 3-18h5v18m10 0 2-19h5v19m13 0 1-21h5l2 21M17 45l5 8m-9-5 9 6m54 0 7-9m-5 9 10-4M30 21h11m15-6h14"/>
  `],
  other:['远洋航线','teal','round',3,`
    <path d="M16 53q6-4 12 0t12 0 12 0 12 0 12 0l7-2M23 58h20m8 0h24M49 16v30M44 23 31 44h13ZM54 21l13 22H54ZM29 47h43l-8 6H37ZM21 26q5-2 9 3 4-5 10-4m20-6q4-2 7 2 4-4 9-3"/>
  `]
};
Object.assign(motifs,{
  MO:['大三巴牌坊','umber','square',-2,`<path d="M11 57h78M23 53h54M27 51V37h46v14M27 37l9-5V24l14-10 14 10v8l9 5M35 32h30M50 8v9m-4-5h8M31 42h38M49 52v-5a2 2 0 0 1 4 0v5m-14 0v-7m22 0v7M41 28h18M45 36v5m10-5v5"/><circle cx="50" cy="22" r="2"/>`],
  AU:['悉尼歌剧院','teal','round',2,`<path d="M13 57h74M21 52h60l-6 5H28ZM25 52 20 37q12 2 22 15L28 24q16 5 23 23M43 34Q49 22 65 15l-8 25M46 52q8-20 36-21L70 52M61 52l13-14M34 32l11 14M21 29h7m45-6h6"/>`],
  CA:['枫叶','rust','round',-3,`<path fill="currentColor" stroke="none" d="M49 57l.5-12-15 3 2-5-14-10 5-2-2-8 9 3 1-5 8 9-4-16 6 3 5-10 5 10 6-3-4 16 8-9 1 5 9-3-2 8 5 2-14 10 2 5-15-3 .5 12Z"/>`],
  DE:['勃兰登堡门','umber','arch',3,`<path d="M13 56h74M18 51h64M20 35h60l2-5H18Zm2-5v-4h56v4M32 26v-4h36v4M47 22l-6-8 8 4 1-7 1 7 8-4-6 8M25 36v15m10-15v15m10-15v15m10-15v15m10-15v15m10-15v15"/>`],
  IT:['斗兽场','rust','round',-4,`<path d="M16 56h70M19 53V30q12-11 28-10v11l33 7v15M21 40q17-9 58 4M25 49v-4q3-4 6-2v6m6 0v-7q3-3 6 0v7m6 0v-6q3-2 6 1v5m6 0v-3q3-2 6 0v3M24 35v-4l5-3v5m6-2v-5l6-1v5"/>`],
  IN:['泰姬陵','umber','round',-2,`<path d="M15 55h70M22 54V31l2-4 2 4v23m48 0V31l2-4 2 4v23M31 55V36h38v19M40 36q-10-9 10-20 20 11 10 20M50 12v5M44 54V44l6-4 6 4v10M34 45h4m24 0h4"/>`],
  RU:['圣瓦西里大教堂','navy','arch',2,`<path d="M15 57h70M25 56V39h11v16m8 1V30h13v26m7 0V39h11v17M26 39q-8-7 5-17 13 10 4 17m30 0q-8-7 5-17 13 10 4 17m-29-9q-10-8 5-19 15 11 6 19M50 8v5m-3 28h6m-6 5h6M29 44v6m41-6v6"/>`]
});
const frames={
 round:'<circle cx="50" cy="50" r="48"/><circle cx="50" cy="50" r="44.7" stroke-width=".8"/>',
 square:'<rect x="4" y="4" width="92" height="92" rx="7"/><rect x="7.5" y="7.5" width="85" height="85" rx="4" stroke-width=".85"/><path d="M13 80v6h8m66-6v6h-8M13 20v-6h8m66 6v-6h-8"/>',
 arch:'<path d="M6 90V39C6-8 94-8 94 39V90Q50 101 6 90Z"/><path d="M9 87V39C9-4 91-4 91 39V87Q50 97 9 87Z" stroke-width=".9"/>'
};
const frameNames=Object.keys(frames);
const inks=['navy','pine','rust','umber','teal'];
function design(code) {
  if(Object.prototype.hasOwnProperty.call(motifs,code))return motifs[code];
  const seed=(code.charCodeAt(0)*29+code.charCodeAt(1));
  const local=/^[A-Z]{2}$/.test(code)?code:'··';
  return [local==='··'?'未标明地区':'地区字印',inks[seed%5],frameNames[seed%3],(seed%9)-4,
    '<path d="M19 54h62M24 28l4-4 4 4m36 0 4-4 4 4"/><text x="50" y="48" font-family="Georgia,serif" font-size="27" letter-spacing="2" fill="currentColor" stroke="none" text-anchor="middle">'+local+'</text>'];
}
function makeStamp(entry, large=false) {
  const [,color,shape,angle,scene]=design(entry.name);
  const holder=document.createElement('span');
  holder.className='town ink-'+color+(large?' blown':'');
  holder.style.setProperty('--slant',angle+'deg');
  const mark=document.createElementNS('http://www.w3.org/2000/svg','svg');
  mark.setAttribute('aria-hidden','true');
  mark.setAttribute('viewBox','0 0 100 100');
  mark.setAttribute('fill','none');
  mark.setAttribute('stroke','currentColor');
  mark.setAttribute('stroke-width','1.55');
  mark.setAttribute('stroke-linecap','round');
  mark.setAttribute('stroke-linejoin','round');
  mark.innerHTML=frames[shape]+'<g transform="translate(5 7) scale(.9 .87)" stroke-width="1.65">'+scene+'</g>';

  const len=Array.from(entry.label).length;
  let face=entry.label;
  if(len>6)face=entry.name;
  const count=numbers.format(entry.count)+' 次';
  for (const [word,size,y,weight] of [[face,len>4&&len<=6?11:15,74,600],[count,Math.min(13.2,65/count.length),88,400]]) {
    const text=document.createElementNS(mark.namespaceURI,'text');
    text.setAttribute('x','50');text.setAttribute('y',y);
    text.setAttribute('font-size',size);
    text.setAttribute('font-weight',weight);
    text.setAttribute('font-family','Georgia,var(--serif)');
    text.setAttribute('text-anchor','middle');
    text.setAttribute('fill','currentColor');text.setAttribute('stroke','none');
    text.textContent=word;
    mark.append(text);
  }
  holder.append(mark);
  return holder;
}

  const daily = find('visit-daily');
  labels.HK = '中国香港';
  labels.MO = '中国澳门';
  const row = find('ink-row');
  const size = 3;
  let stamps = [], offset = 0;
  const shelf = find('visit-geography'), preferences = find('visit-preferences');
  const large = shelf.querySelector('.enlarger');
  const head = shelf.querySelector('.imprint-head');
  let enlargedButton;
  function magnify(entry,button) {
    enlargedButton=button;
    find('put-back').textContent = '';
    find('put-back').append(makeStamp(entry,true));
    find('scene-name').textContent=design(entry.name)[0];
    find('scene-count').textContent=entry.label+' · '+numbers.format(entry.count)+' 次浏览';
    head.hidden=row.hidden=true;
    large.hidden=false;
    const closeControl=find('put-back');
    closeControl.focus({preventScroll:true});
    if (document.activeElement!==closeControl) requestAnimationFrame(()=>{
      if(!large.hidden && !shelf.inert) closeControl.focus({preventScroll:true});
    });
  }
  function restoreShelf(focus=true) {
    if (large.hidden) return;
    large.hidden=true;
    head.hidden=row.hidden=false;
    if (focus) enlargedButton?.focus({preventScroll:true});
    enlargedButton=null;
  }
  find('all-stamps').addEventListener('click',()=>restoreShelf());
  find('put-back').addEventListener('click',()=>restoreShelf());
  function move(delta) {
    if (!stamps.length) return;
    restoreShelf(false);
    const groups=Math.ceil(stamps.length/size);
    offset=(offset+delta+groups)%groups;
    find('ink-page').textContent=(offset+1)+' / '+groups;
    row.textContent = '';
    for (const entry of stamps.slice(offset*size,(offset+1)*size)) {
      const item=document.createElement('span');
      item.setAttribute('role','listitem');
      const control=document.createElement('button');
      control.type='button';
      control.className='stamp-btn';
      control.setAttribute('aria-label',entry.label+'，'+numbers.format(entry.count)+' 次浏览。放大邮戳，'+design(entry.name)[0]);
      control.title=entry.label+' · '+design(entry.name)[0];
      const alt=document.createElement('span');
      alt.className='letter-sr-only';
      alt.textContent=entry.label+' '+numbers.format(entry.count)+' 次';
      control.append(makeStamp(entry),alt);
      control.addEventListener('click',()=>magnify(entry,control));
      item.append(control);
      row.append(item);
    }
  }
  let touchOrigin, swipedAt=-Infinity;
  row.addEventListener('touchstart',e=>{touchOrigin=e.touches.length===1?e.touches[0]:null},{passive:true});
  row.addEventListener('touchcancel',()=>{touchOrigin=null},{passive:true});
  row.addEventListener('touchend',e=>{
    if(!touchOrigin)return;
    const end=e.changedTouches[0], dx=end.clientX-touchOrigin.clientX,dy=end.clientY-touchOrigin.clientY;
    touchOrigin=null;
    if(stamps.length>size&&Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)*1.5){
      swipedAt=performance.now();move(dx<0?1:-1);
    }
  },{passive:true});
  row.addEventListener('click',e=>{if(e.detail&&performance.now()-swipedAt<350)e.stopPropagation()},true);
  find('prev-ink').addEventListener('click',()=>move(-1));
  find('next-ink').addEventListener('click',()=>move(1));
  function showRegions(regions, period) {
    const selected = stamps[offset * size]?.name;
    stamps = regions.map(r => ({...r, label: labels[r.name] ?? names?.of(r.name) ?? r.name}));
    const list = find('visit-localities');
    list.textContent = '';
    for (const entry of stamps) {
      const tr = list.insertRow();
      tr.insertCell().textContent = entry.label;
      tr.insertCell().textContent = numbers.format(entry.count);
    }
    find('region-table').hidden = !stamps.length;
    find('visit-geography').hidden = !stamps.length;
    find('visit-region-note').textContent = '网络出口地区 · 近 ' + period + ' 天';
    find('ink-page').parentElement.hidden = stamps.length <= size;
    offset = Math.max(0, Math.floor(stamps.findIndex(s=>s.name === selected) / size));
    move(0);
  }

  let flights = [], selectedDate;
  const svgNode = (type, attrs) => {
    const node = document.createElementNS(art.namespaceURI,type);
    for(const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    return node;
  };
  // Use stable ink positions so selecting a day never rearranges the print.
  function seed(value) {
    return () => ((value = Math.imul(value,1664525) + 1013904223 >>> 0) / 4294967296);
  }
  function engraveWater() {
    const water = find('reflection'), r=seed(128);
    const strokes = [[],[],[]];
    for(let i=0;i<580;i++){
      const s=r(),y=194+62*s, x=r()*585-20;
      const end=x+1+r()*(1-s*.55)*36;
      strokes[i%2].push('M'+x.toFixed(1)+' '+y.toFixed(1)+'H'+end.toFixed(1));
    }
    for(let i=0;i<118;i++) {
      const v=r(),y=194+61*v, x=128+(r()+r()-1)*(44+v*33);
      strokes[2].push('M'+x.toFixed(1)+' '+y.toFixed(1)+'h'+(1+r()*11).toFixed(1));
    }
    strokes.forEach((paths,i)=>water.append(svgNode('path',{
      d:paths.join(' '),stroke:['var(--sky-line)','var(--sea-deep)','var(--glow)'][i],
      'stroke-width':[.75,.55,.97][i],opacity:[.38,.35,.72][i]
    })));
  }
  engraveWater();
  function selectDay(index) {
    const day = flights[index];
    if (!day) return;
    selectedDate = day.date;
    syncWeek(index);
    slider.value = index;
    slider.setAttribute('aria-valuetext',day.date + '，' + numbers.format(day.count) + ' 次浏览');
    find('visit-day-date').dateTime = day.date;
    find('visit-day-date').textContent = day.date.slice(5).replace('-', '/');
    find('visit-day-count').textContent = numbers.format(day.count);
    find('arrival').style.transform='translateX('+(day.x-128)+'px)';
    find('guide-line').setAttribute('d','M0 '+(day.y+8)+'V189');
    find('visit-marker').setAttribute('transform', 'translate('+day.x+' 0)');
    flights.forEach((p,i)=>p.birds.classList.toggle('chosen',i===index));
    find('visit-landscape').classList.toggle('only-day',flights.length===1);
  }
  function drawTrail(days) {
    week=-1;
    const peak = Math.max(1, ...days.map(d=>d.count));
    const dots = find('visit-dots');
    dots.textContent = '';
    // Each date has one brushstroke. Fit the full range without cramming quiet days together.
    const wings = [
      'M-14 -3 Q-8 -6 -.5 -.6 Q3.6 -8 11.5 -8 Q4.3 -5.6 1.8 -.3 L2.7 .3 1 .6 -.1 2 -1.2 .35 Q-6 -3.6 -14 -3',
      'M-12 -10 Q-4 -9 0 -1 Q4 -4.7 13 -2 Q6 -3.2 1.6 -.1 L3 1 .6 .6 -.3 2 -2 .4 Q-4 -5.5 -12 -10',
      'M-11 -7 C-5 -7 -2 -4 0 -.7 C3 -4 8 -4.6 14 -2 C7 -3.1 3 -1.6 1 .4 L1.8 1.5 -.3 1 -1.6 1.8 C-3 -2 -5 -5 -11 -7',
      'M-9 -12 Q-4 -11 .1 -.7 Q3 -7 9 -9 Q3 -4 1 1 L-1.4 1 Q-3 -6 -9 -12',
      'M-15 -4 Q-5 -5 .4 -.9 Q9 -3 13 2 Q8 -1 .5 1.2 L-.7 2 -1 .6 Q-8 -3 -15 -4'
    ];
    flights=days.map((day,i)=>{
      const x=days.length===1 ? 280 : 27 + i*506/(days.length-1);
      const birds=svgNode('g',{});
      const r=seed(Number(day.date.replace(/-/g,''))^194623);
      r();r();r();
      const y=day.count ? 173 - Math.sqrt(day.count/peak)*136 : 182;
      if(day.count){
        const pose=wings[Math.floor(r()*wings.length)];
        const scale=(.78+r()*.55)*Math.min(1.26,14/days.length+.19);
        const tilt=r()*32-17;
        const bird=svgNode('path',{d:pose,transform:'translate('+x+' '+y+') rotate('+tilt.toFixed(1)+') scale('+scale.toFixed(2)+')',opacity:(.62+.38*r()).toFixed(2)});
        birds.append(bird);
      } else {
        birds.append(svgNode('circle',{cx:x,cy:182,r:3,stroke:'var(--wing)','stroke-width':1,fill:'none'}));
      }
      dots.append(birds);
      return {...day,x,y,birds};
    });
    find('flight-hint').textContent=days.length > 1 ? '一鸟一日，滑动查看' : '当天浏览次数';
    slider.setAttribute('aria-label','飞鸟越高，浏览越多。空心圆代表零次。左右滑动或用方向键逐日查看浏览次数');
    if(days.some(d=>!d.count)) find('flight-hint').textContent='空心为零，滑动查看';
    if (!days.some(d=>d.count)) find('flight-hint').textContent='这几天还没有浏览';
    slider.max = days.length - 1;
    slider.disabled = days.length === 1;
    const previous = flights.findIndex(d=>d.date === selectedDate);
    selectDay(previous < 0 ? days.length-1 : previous);
  }
  function navigate(index) {
    if (flights.length>1 && flights.every(day=>day.count>0)) find('flight-hint').textContent='飞得越高，浏览越多';
    if (flights[index]?.date!==selectedDate) selectDay(index);
  }
  slider.addEventListener('input',()=>navigate(+slider.value));
  function pointerDay(e) {
    if (flights.length<2) return;
    const box=art.getBoundingClientRect();
    const ratio = Math.max(0,Math.min(1, ((e.clientX-box.left)/box.width*560-27)/506));
    const index=Math.round(ratio * (flights.length-1));
    navigate(index);
  }
  art.addEventListener('pointerdown', e=>{
    if (!e.isPrimary || e.button!==0 || flights.length<2) return;
    slider.focus({preventScroll:true});
    art.setPointerCapture(e.pointerId);
    pointerDay(e);
  });
  art.addEventListener('pointermove',e=>{
    if (art.hasPointerCapture(e.pointerId) || (e.pointerType==='mouse' && e.buttons===0)) pointerDay(e);
  });
  // The daily strip and the moving boat always indicate the same selected date.
  const strip=find('date-strip');
  const byDate=find('by-date'), byArea=find('by-area');
  const weekSize=7;
  let week=-1;
  function syncWeek(index) {
    if(!flights.length)return;
    const next=Math.floor((flights.length-1-index)/weekSize);
    const pages=Math.ceil(flights.length/weekSize);
    if(week!==next){
      week=next;
      const end=flights.length-week*weekSize, start=Math.max(0,end-weekSize);
      const max=Math.max(1,...flights.map(d=>d.count));
      find('days-back').disabled=week===pages-1;
      find('days-next').disabled=week===0;
      find('week-num').textContent=(pages-week)+' / '+pages;
      find('date-span').textContent=flights[start].date.slice(5).replace('-','/')+' – '+flights[end-1].date.slice(5).replace('-','/');
      find('date-pages').hidden=pages===1||find('date-sheet').hidden;
      strip.textContent = '';
      for(let k=start;k<end;k++){
        const day=flights[k], cell=document.createElement('button');
        cell.type='button';
        cell.dataset.index=k;
        cell.setAttribute('aria-label',day.date+'，'+numbers.format(day.count)+' 次浏览');
        const date=document.createElement('time');
        date.dateTime=day.date;
        date.textContent=day.date.slice(8)+'日';
        const n=document.createElement('span');
        n.textContent=numbers.format(day.count);
        if (n.textContent.length>4) n.className='lengthy';
        const mark=document.createElement('i');
        mark.style.setProperty('--amount',day.count/max);
        cell.append(n,mark,date);
        cell.addEventListener('click',()=>navigate(k));
        strip.append(cell);
      }
    }
    for(const cell of strip.children)cell.setAttribute('aria-pressed',String(+cell.dataset.index===index));
  }
  find('days-back').addEventListener('click',()=>navigate(Math.max(0,+slider.value-weekSize)));
  find('days-next').addEventListener('click',()=>navigate(Math.min(flights.length-1,+slider.value+weekSize)));
  strip.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    navigate(Math.min(flights.length-1,Math.max(0,+slider.value+(e.key==='ArrowLeft'?-1:1))));
    strip.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  });
  const pageCount=6;
  let areaPage=0;
  function viewAreas(delta){
    const n=Math.max(1,Math.ceil(stamps.length/pageCount));
    areaPage=(areaPage+delta+n)%n;
    find('area-num').textContent=(areaPage+1)+' / '+n;
    const list=find('area-list');
    list.textContent = '';
    stamps.slice(areaPage*pageCount,(areaPage+1)*pageCount).forEach((region,i)=>{
      const item=document.createElement('span');
      item.setAttribute('role','listitem');
      const link=document.createElement('button');
      link.type='button';
      const name=document.createElement('span'), value=document.createElement('span');
      name.textContent=region.label;
      value.textContent=numbers.format(region.count)+' 次';
      link.append(name,document.createElement('i'),value);
      link.title=region.label+' · '+value.textContent+'，查看邮戳';
      link.setAttribute('aria-label',link.title);
      link.addEventListener('click',()=>{
        const index=areaPage*pageCount+i;
        offset=Math.floor(index/size);
        move(0);
        daily.open=false;
        shelf.inert=false;
        magnify(region,row.querySelectorAll('button')[index%size]);
      });
      item.append(link);
      list.append(item);
    });
  }
  find('area-back').addEventListener('click',()=>viewAreas(-1));
  find('area-next').addEventListener('click',()=>viewAreas(1));
  function setLedger(dates){
    byDate.setAttribute('aria-pressed',String(dates));
    byArea.setAttribute('aria-pressed',String(!dates));
    find('date-sheet').hidden=!dates;
    find('area-sheet').hidden=dates;
    find('area-range').hidden=dates||stamps.length>pageCount;
    find('area-pages').hidden=dates||stamps.length<=pageCount;
    if(!dates)viewAreas(0);
    find('date-pages').hidden=!dates||flights.length<=weekSize;
  }
  byDate.addEventListener('click',()=>setLedger(true));
  byArea.addEventListener('click',()=>setLedger(false));
  function syncPeriod(){
    restoreShelf(false);
    byArea.hidden=!stamps.length;
    areaPage=0;
    find('area-range').textContent='近 '+selectedPeriod+' 天';
    setLedger(!stamps.length||byDate.getAttribute('aria-pressed')==='true');
    if(!stamps.length&&!daily.open&&!preferences.open)daily.open=true;
  }
  const slip=panel.querySelector('.slip');
  function noteState(changed){
    const other=changed===daily?preferences:daily;
    if(changed.open){
      other.open=false;
      restoreShelf(false);
    }
    shelf.inert=daily.open||preferences.open;
  }
  for (const item of [daily,preferences]) {
    item.addEventListener('toggle',()=>noteState(item));
  }
  panel.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    const opened=slip.querySelector('details[open]');
    if (opened) {
      opened.open=false;
      opened.querySelector('summary').focus({preventScroll:true});
    } else if(!large.hidden)restoreShelf();
    else return;
    e.preventDefault();
  });
  function showNotice(message) {
    breakdown.hidden = true;
    daily.open = false;
    daily.hidden = true;
    feedback.textContent = message;
    retry.hidden = false;
  }

  function validate(data, period) {
    const {since, days, regions} = data;
    if ((since !== null && !isDate(since)) || !Array.isArray(days) || !Array.isArray(regions) ||
        days.length > period || (since === null && days.length) ||
        !days.every(day => isDate(day.date) && isCount(day.count)) ||
        !regions.every(region => /^(?:[A-Z]{2}|other|unknown)$/.test(region.name) && isCount(region.count))) {
      throw new Error('Invalid visit summary');
    }

  }

  function showSummary({since, days, regions}, period) {
    if (!days.length) {
      showNotice('这段时间尚无浏览记录。');
      return;
    }
    feedback.textContent = '';
    const total = days.reduce((sum, day) => sum + day.count, 0);
    find('visit-period').textContent = `近 ${period} 天`;
    find('visit-count').textContent = numbers.format(total);

    const rows = find('visit-rows');
    const axis = find('visit-axis');
    rows.textContent = '';
    axis.textContent = '';
    drawTrail(days);
    for (const {date, count} of days) {
      const row = rows.insertRow();
      row.insertCell().textContent = date;
      row.insertCell().textContent = numbers.format(count);
    }
    for (const date of new Set([days[0].date, days[days.length - 1].date])) {
      const label = document.createElement('span');
      label.textContent = date.slice(5).replace('-', '/');
      axis.appendChild(label);
    }
    find('notes-on-data').textContent = '自 ' + since.replace(/-/g, '.') + ' 起，按北京时间统计。同一人可多次浏览。每只飞鸟代表一天，飞得越高，当天的浏览次数越多。空心圆表示零次。邮戳按整个时段的网络出口地区汇总。';
    showRegions(regions, period);
    daily.hidden = false;
    syncPeriod();
    breakdown.hidden = false;
    if (document.activeElement === retry) panel.querySelector('[aria-pressed="true"]').focus();
    retry.hidden = true;
  }

  // Each period has its own public region totals. Keep the most recent
  // successful response in this tab, including while a refresh is running.
  let embedded = {};
  try {
    embedded = JSON.parse(find('visit-snapshot')?.textContent || '{}') || {};
  } catch { /* The live endpoint is still usable. */ }
  const summaries = new Map();
  let visible;
  function asOf(time) {
    const stamp = new Date(time + 8 * 3600000).toISOString();
    return '汇总至 ' + stamp.slice(0, 10).replace(/-/g, '.') + ' ' + stamp.slice(11, 16) + '（北京时间）';
  }

  function display(entry, period) {
    const {data} = entry;
    if (visible?.period !== period || JSON.stringify(visible.data) !== JSON.stringify(data)) {
      showSummary(data, period);
    }
    visible = entry;
  }

  async function requestSummary(period, signal) {
    const url = new URL(service);
    url.searchParams.set('days', period);
    const response = await fetch(url, {signal, credentials: 'omit', referrerPolicy: 'no-referrer'});
    if (!response.ok) throw new Error('Summary unavailable');
    const data = await response.json();
    validate(data, period);
    return data;
  }

  async function load(period) {
    currentRequest?.abort();
    selectedPeriod = period;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.visitDays) === period)));
    panel.setAttribute('aria-busy', 'true');
    retry.hidden = true;

    let saved = summaries.get(period);
    try {
      if (!saved && embedded[period]) {
        const {asOf: time, since, days, regions} = embedded[period];
        const data = {since, days, regions};
        validate(data, period);
        if (days.length && Number.isSafeInteger(time) && time > 0 && time < 8640000000000000) {
          saved = {data, time, period};
          summaries.set(period, saved);
        }
      }
      if (saved) {
        display(saved, period);
        feedback.textContent = asOf(saved.time);
      }
    } catch {
      saved = null;
      summaries.delete(period);
    }
    if (snapshotOnly) {
      panel.removeAttribute('aria-busy');
      if (saved) {
        feedback.textContent = '本机预览 · ' + asOf(saved.time);
      } else {
        breakdown.hidden = true;
        feedback.textContent = '本机还没有这段时间的公开汇总。';
        const live = document.createElement('a');
        live.href = 'https://huzhuangyan.com/guestbook/#visit-summary';
        live.textContent = '查看线上来访记录 →';
        feedback.append(live);
      }
      return;
    }
    if (!saved) {
      visible = null;
      breakdown.hidden = true;
      daily.hidden = true;
      daily.open = false;
      feedback.textContent = '正在读取来访记录…';
    }

    // Abort a stalled fetch and retry once. A newer period always takes priority.
    for (let attempt = 0; attempt < 2; attempt++) {
      const request = new AbortController();
      currentRequest = request;
      const timer = setTimeout(() => request.abort(), 4500);
      let data;
      try {
        data = await requestSummary(period, request.signal);
      } catch {
        if (currentRequest !== request) return;
        if (attempt === 0) continue;
      } finally {
        clearTimeout(timer);
      }
      if (currentRequest !== request) return;
      panel.removeAttribute('aria-busy');
      if (!data || (!data.days.length && saved)) {
        if (!saved) showNotice('暂时无法更新来访记录。');
        retry.hidden = false;
        return;
      }
      try {
        const fresh = {data, time: Date.now(), period};
        display(fresh, period);
        if (data.days.length) {
          summaries.set(period, fresh);
          feedback.textContent = '';
          retry.hidden = true;
        }
      } catch {
        // Rendering problems should not be reported as network failures.
        showNotice('无法绘制来访图。近 ' + period + ' 天共 ' +
          numbers.format(data.days.reduce((total, day) => total + day.count, 0)) + ' 次浏览。');
      }
      return;
    }
  }

  buttons.forEach(button => button.addEventListener('click', () => load(Number(button.dataset.visitDays))));
  retry.addEventListener('click', () => load(selectedPeriod));
  panel.querySelector('.visit-ranges').hidden = false;
  load(30);
})();
