/* Ashoka motion layer — vanilla JS, no libraries or network calls. */
(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const make = (tag, cls, txt) => { const el = document.createElement(tag); if (cls) el.className = cls; if (txt) el.textContent = txt; return el; };
  document.documentElement.classList.add('motion-ready');
  const progress = make('div', 'read-progress'); progress.setAttribute('aria-hidden', 'true'); document.body.append(progress);
  const top = make('button', 'motion-top', '↑'); top.type = 'button'; top.setAttribute('aria-label', 'Back to top'); document.body.append(top);
  top.addEventListener('click', () => window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'}));
  const header = $('header'); header?.classList.add('motion-header');
  let scrollFrame = 0;
  function updateScroll(){scrollFrame=0;const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform=`scaleX(${max>0?Math.min(1,Math.max(0,scrollY/max)):0})`;header?.classList.toggle('is-scrolled',scrollY>24);top.classList.toggle('is-visible',scrollY>650);}
  function requestScroll(){if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScroll)}
  addEventListener('scroll',requestScroll,{passive:true}); addEventListener('resize',requestScroll); updateScroll();
  if(!reduced.matches){
    $$('.hero-copy,.pagehero .intro').forEach(el=>{el.classList.add('motion-enter');[...el.children].forEach((child,i)=>child.style.setProperty('--enter-index',Math.min(i,5)))});
    $$('.hero-visual,.pagehero .feature-img').forEach(el=>el.classList.add('motion-hero'));
  }
  const reveal = $$('.sectionhead,.stats,.campus,.events-shell,.quote,.admission,.cta-band,.section .split>.intro,.section .split>.feature-img,.wide-img,.tile,.panel,.program,.benefit,.news,.tablebox,.faq details,.gallery button,.gallery-tile,.recruiters');
  if('IntersectionObserver' in window && !reduced.matches){
    const observer = new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('reveal-pending');observer.unobserve(e.target)}}),{threshold:0.08,rootMargin:'0px 0px 8px 0px'});
    reveal.forEach(el=>{if(el.getBoundingClientRect().top<innerHeight+10 || el.hidden || el.closest('[hidden]'))return;el.classList.add('reveal-item','reveal-pending');let siblings=[...el.parentElement.children];el.style.setProperty('--reveal-delay',`${Math.min(siblings.indexOf(el)%4,3)*65}ms`);observer.observe(el)});
    // Browser Find, keyboard and filters must never leave content invisible.
    document.addEventListener('focusin',e=>e.target.closest('.reveal-pending')?.classList.remove('reveal-pending'));
    reduced.addEventListener('change',e=>{if(e.matches){observer.disconnect();$$('.reveal-pending').forEach(el=>el.classList.remove('reveal-pending'))}});
  }
  $$('.tile,.program,.news').forEach(card=>{
    // Form panels and interactive controls retain stable positions when typing.
    if(card.querySelector('input,textarea,select'))return;
    card.classList.add('motion-tilt');let raf=0;
    function reset(){cancelAnimationFrame(raf);raf=0;card.style.setProperty('--rx','0deg');card.style.setProperty('--ry','0deg')}
    card.addEventListener('pointermove',e=>{if(!fine.matches||reduced.matches||e.pointerType==='touch')return;const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{card.style.setProperty('--rx',`${(-y*5).toFixed(2)}deg`);card.style.setProperty('--ry',`${(x*6).toFixed(2)}deg`)})});
    card.addEventListener('pointerleave',reset);card.addEventListener('pointercancel',reset);card.addEventListener('focusin',reset);
  });
  // Existing gallery grids and their lightboxes remain intact; coverflow uses their photos.
  function createGallery(source, filters){
    const originals=$$('[data-photo]',source);if(originals.length<2)return;
    const items=originals.map(b=>({button:b,src:b.dataset.photo,caption:b.dataset.caption||$('img',b)?.alt||'Campus photograph',category:b.dataset.gallery||'all'}));
    const box=make('div','motion-gallery');box.setAttribute('role','region');box.setAttribute('aria-label','Interactive rotating campus gallery');
    const heading=make('div','mg-heading'),copy=make('div');copy.append(make('h3','','Explore campus moments'),make('p','','A rotating collection of original Ashoka photographs.'));
    const controls=make('div','mg-controls');
    function control(cls,txt,label){const b=make('button','mg-control '+cls,txt);b.type='button';b.setAttribute('aria-label',label);b.title=label;return b}
    const prev=control('mg-prev','‹','Previous photograph'),pause=control('mg-pause','Ⅱ','Pause rotation'),next=control('mg-next','›','Next photograph');controls.append(prev,pause,next);heading.append(copy,controls);
    const stage=make('div','mg-stage');stage.tabIndex=0;stage.setAttribute('aria-label','Photo carousel. Use left and right arrow keys to rotate.');
    const bottom=make('div','mg-bottom'),caption=make('span','mg-caption'),count=make('span','mg-count');bottom.append(caption,count);
    const dots=make('div','mg-dots');dots.setAttribute('aria-label','Choose photograph');const hint=make('p','mg-hint','Swipe or use arrows to rotate · Select the centre photo to enlarge');box.append(heading,stage,bottom,dots,hint);source.before(box);
    let list=items.slice(),active=0,playing=!reduced.matches,hovered=false,focused=false,visible=false,timer=0,down=null,dragged=false;
    function wrap(i,n){return (i%n+n)%n}
    function clear(){if(timer)clearInterval(timer);timer=0}
    function sync(){clear();pause.textContent=playing?'Ⅱ':'▶';pause.setAttribute('aria-label',playing?'Pause rotation':'Play rotation');pause.title=playing?'Pause rotation':'Play rotation';pause.disabled=list.length<2;prev.disabled=next.disabled=list.length<2;if(playing&&!hovered&&!focused&&visible&&!document.hidden&&list.length>1&&!$('#modal')?.open)timer=setInterval(()=>move(1),4200)}
    function render(){const n=list.length;if(!n)return;active=wrap(active,n);const cards=$$('.mg-card',stage);cards.forEach((card,i)=>{let slot=wrap(i-active,n);if(slot>Math.floor(n/2))slot-=n;if(n%2===0&&slot===n/2&&i<active)slot=-slot;const d=Math.abs(slot);card.style.setProperty('--slot',slot);card.style.setProperty('--scale',d===0?1:d===1?.86:.70);card.style.setProperty('--depth',10-d);card.style.setProperty('--card-opacity',d===0?1:d===1?.96:.67);card.classList.toggle('is-active',d===0);card.classList.toggle('is-out',d>2);card.tabIndex=d===0?0:-1;card.setAttribute('aria-hidden',String(d>2));card.setAttribute('aria-label',`${list[i].caption}${d===0?' — enlarge photograph':' — bring to centre'}`)});caption.textContent=list[active].caption;count.textContent=`${active+1} / ${n}`;$$('.mg-dot',dots).forEach((dot,i)=>dot.setAttribute('aria-current',String(i===active)));}
    function move(delta){if(list.length<2)return;active=wrap(active+delta,list.length);render()}
    function rebuild(category='all'){
      list=items.filter(x=>category==='all'||x.category===category);active=0;stage.replaceChildren();dots.replaceChildren();
      list.forEach((item,i)=>{const card=make('button','mg-card');card.type='button';const img=make('img');img.src=item.src;img.alt=item.caption;img.loading='lazy';img.draggable=false;card.append(img,make('span','',item.caption));card.addEventListener('click',e=>{if(dragged){e.preventDefault();return}if(active===i){item.button.click();sync()}else{active=i;render();if(e.detail===0)card.focus();sync()}});stage.append(card);const dot=make('button','mg-dot');dot.type='button';dot.setAttribute('aria-label',`Show ${item.caption}`);dot.addEventListener('click',()=>{active=i;render();sync()});dots.append(dot)});render();sync();}
    prev.addEventListener('click',()=>{move(-1);sync()});next.addEventListener('click',()=>{move(1);sync()});pause.addEventListener('click',()=>{playing=!playing;sync()});
    box.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'){hovered=true;sync()}});box.addEventListener('pointerleave',()=>{hovered=false;sync()});box.addEventListener('focusin',()=>{focused=true;sync()});box.addEventListener('focusout',()=>{requestAnimationFrame(()=>{focused=box.contains(document.activeElement);sync()})});
    stage.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const fromCard=e.target.classList.contains('mg-card');move(e.key==='ArrowLeft'?-1:1);if(fromCard)$('.mg-card.is-active',stage)?.focus();sync()}});
    stage.addEventListener('pointerdown',e=>{if(e.button!==0)return;down={x:e.clientX,y:e.clientY,id:e.pointerId};dragged=false});
    stage.addEventListener('pointerup',e=>{if(!down||down.id!==e.pointerId)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;down=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2){dragged=true;move(dx<0?1:-1);sync();setTimeout(()=>dragged=false,250)}});
    stage.addEventListener('pointercancel',()=>{down=null;dragged=false});
    if('IntersectionObserver' in window){new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()},{threshold:.3}).observe(box)}else visible=true;
    document.addEventListener('visibilitychange',sync);$('#modal')?.addEventListener('close',sync);reduced.addEventListener('change',e=>{if(e.matches)playing=false;sync()});
    filters?.addEventListener('click',e=>{const b=e.target.closest('[data-gallery-filter]');if(b)rebuild(b.dataset.galleryFilter)});
    rebuild();
  }
  const homeGallery=$('#life .gallery');if(homeGallery)createGallery(homeGallery);
  const campusFilters=$('#galleryFilters');if(campusFilters){const source=$('#gallery .cards');if(source)createGallery(source,campusFilters)}
})();
