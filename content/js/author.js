(() => {
 for(const link of document.querySelectorAll('[data-work-share]')){
  const label=link.textContent
  let timer
  link.addEventListener('click',async e=>{
   if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return
   if(!navigator.share&&!navigator.clipboard?.writeText)return
   e.preventDefault()
   try{
    if(navigator.share){
     await navigator.share({title:link.dataset.workShare,url:link.href})
    }else{
     await navigator.clipboard.writeText(link.href)
     link.textContent='已复制链接'
     clearTimeout(timer)
     timer=setTimeout(()=>{link.textContent=label},2200)
    }
   }catch(error){
    if(error.name!=='AbortError')location.assign(link.href)
   }
  })
 }
 const reel=document.querySelector('.flip')
 if (reel) {
  const items=Array.from(reel.querySelectorAll('.print'))
  const controls=reel.querySelector('.flip-tools')
  const number=n=>String(n).padStart(2,'0')
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  let moving=[]
  function settle(){
   moving.forEach(animation=>animation.cancel())
   moving=[]
   for(const item of items){
    item.inert=false
    item.removeAttribute('data-retiring')
   }
  }
  // The prints share a grid cell. Only the incoming one can receive focus.
  function exchange(previous,next,step){
   if(still.matches||!next.animate)return
   previous.inert=true
   previous.setAttribute('data-retiring','')
   const depart=previous.animate([
    {opacity:1,transform:'none'},
    {opacity:0,transform:`translateX(${-step*8}%) rotate(${-step*1.5}deg)`}
   ],{duration:155,easing:'ease-in',fill:'forwards'})
   depart.onfinish=()=>{
    previous.removeAttribute('data-retiring')
    previous.inert=false
    depart.cancel()
   }
   const enter=(node,transform,duration,delay)=>node.animate(
    [{opacity:0,transform},{opacity:1,transform:'none'}],
    {duration,delay,easing:'cubic-bezier(.2,.74,.18,1)',fill:'backwards'})
   moving=[depart,
    enter(next.querySelector('.illustration'),`translateX(${step*12}%) rotate(${step*2}deg)`,355,65),
    enter(next.querySelector('h3'),'translateY(6px)',225,110),
    enter(next.querySelector('.cue'),'translateY(4px)',210,145)]
  }
  let current=0
  function choose(delta) {
   settle()
   const previous=items[current]
   const moveFocus=previous===document.activeElement
   previous.hidden=true
   current=(current+delta+items.length)%items.length
   items[current].hidden=false
   exchange(previous,items[current],delta)
   if(moveFocus)items[current].focus({preventScroll:true})
   controls.querySelector('span').textContent=number(current+1)+' / '+number(items.length)
  }
  addEventListener('pagehide',settle)
  for (const b of controls.querySelectorAll('button'))b.addEventListener('click',()=>choose(Number(b.dataset.step)))
  reel.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault()
   choose(e.key==='ArrowLeft'?-1:1)
  })
  controls.hidden=items.length<2
  const strip=reel.querySelector('.pictures')
  let start=null,swiped=0
  strip.addEventListener('touchstart',e=>{
   start=e.touches.length===1?e.touches[0]:null
   swiped=0
  },{passive:true})
  strip.addEventListener('touchcancel',()=>{start=null},{passive:true})
  strip.addEventListener('touchend',e=>{
   if(!start)return
   const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
   start=null
   if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.8){
    swiped=Date.now()
    choose(dx<0?1:-1)
   }
  },{passive:true})
  strip.addEventListener('click',e=>{if(e.detail&&Date.now()-swiped<450)e.preventDefault()})
 }
 const fold=document.getElementById('fold')
 if(fold){
  function open(){if(location.hash==='#fold')fold.open=true}
  addEventListener('hashchange',open);open()
 }
 const moods=document.querySelector('.moods')
 if(moods){
  moods.hidden=false
  for (const opt of moods.querySelectorAll('button'))opt.addEventListener('click',()=>{
   for(const picture of document.querySelectorAll('.face-picture'))picture.hidden=picture.dataset.card!==opt.dataset.mood
   for(const item of moods.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item===opt))
  })
 }
})()
