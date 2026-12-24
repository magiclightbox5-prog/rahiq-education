(()=>{
const root=document.querySelector('.hero-slideshow');if(!root)return;
const slides=[...root.querySelectorAll('[data-hero-slide]')], images=[...root.querySelectorAll('[data-hero-image]')], dots=[...root.querySelectorAll('[data-hero-go]')];
if(slides.length<2||slides.length!==images.length)return;
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
const pause=root.querySelector('[data-hero-pause]');let active=0, revealTimer, nextTimer, manualPause=motion.matches, hovering=false, focused=false;
const lang=()=>document.documentElement.lang==='en';
function label(){if(!pause)return;pause.textContent=manualPause?(lang()?'Play slideshow':'تشغيل العرض'):(lang()?'Pause slideshow':'إيقاف العرض');pause.setAttribute('aria-pressed',String(manualPause));}
function schedule(){clearTimeout(nextTimer);if(!manualPause&&!hovering&&!focused&&!document.hidden&&!root.closest('[hidden]'))nextTimer=setTimeout(()=>show(active+1),8000);}
function reveal(){clearTimeout(revealTimer);root.classList.remove('is-image-only');slides[active].inert=false;slides[active].setAttribute('aria-hidden','false');}
function show(index){clearTimeout(revealTimer);clearTimeout(nextTimer);active=(index+slides.length)%slides.length;root.classList.add('is-image-only');slides.forEach((s,i)=>{s.classList.toggle('is-active',i===active);s.inert=true;s.setAttribute('aria-hidden','true');});images.forEach((im,i)=>{im.classList.toggle('is-active',i===active);im.loading='eager';im.setAttribute('aria-hidden',String(i!==active));});dots.forEach((d,i)=>d.setAttribute('aria-current',String(i===active)));root.querySelectorAll('[data-hero-current],[data-hero-image-current]').forEach(n=>n.textContent=String(active+1).padStart(2,'0'));if(motion.matches||manualPause)reveal();else revealTimer=setTimeout(reveal,1900);schedule();}
root.querySelectorAll('[data-hero-prev],[data-hero-next],[data-hero-go],[data-hero-pause]').forEach(b=>b.disabled=false);
root.querySelector('[data-hero-prev]')?.addEventListener('click',()=>show(active-1));root.querySelector('[data-hero-next]')?.addEventListener('click',()=>show(active+1));dots.forEach(d=>d.addEventListener('click',()=>show(Number(d.dataset.heroGo))));
pause?.addEventListener('click',()=>{manualPause=!manualPause;if(manualPause)reveal();label();schedule();});
root.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovering=true;clearTimeout(nextTimer);}});root.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hovering=false;schedule();}});
root.addEventListener('focusin',()=>{focused=true;clearTimeout(nextTimer);});root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)){focused=false;schedule();}});
document.addEventListener('visibilitychange',schedule);window.addEventListener('hashchange',()=>{if(!root.closest('[hidden]'))show(active);else clearTimeout(nextTimer);});window.addEventListener('raheeq:languagechange',label);motion.addEventListener?.('change',()=>{manualPause=motion.matches;if(manualPause)reveal();label();schedule();});
label();show(0);
})();