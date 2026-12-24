(()=>{
  'use strict';
  const root=document.documentElement, key='raheeq-child-theme-v1', themes=['honey','ocean','garden'];
  let chosen='honey';try{const v=localStorage.getItem(key);if(themes.includes(v))chosen=v;}catch(e){}
  root.dataset.kidTheme=chosen;
  function init(){
    if(document.querySelector('.kid-theme-control'))return;
    const control=document.createElement('div');control.className='kid-theme-control';
    control.innerHTML='<button type="button" class="kid-theme-toggle" aria-expanded="false" aria-controls="kid-theme-panel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.5-3.3 1.6 1.6 0 0 1 1.2-2.7H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9Z"/><circle cx="7.5" cy="10" r="1"/><circle cx="11" cy="6.5" r="1"/><circle cx="15.5" cy="7.5" r="1"/></svg><span>ألوان الموقع</span></button><div class="kid-theme-panel" id="kid-theme-panel" hidden><p>اختر عالمك اللوني</p><button class="kid-theme-option" type="button" data-theme-choice="honey"><span class="kid-theme-swatch" aria-hidden="true"></span><span>عالم العسل</span></button><button class="kid-theme-option" type="button" data-theme-choice="ocean"><span class="kid-theme-swatch" aria-hidden="true"></span><span>عالم المحيط</span></button><button class="kid-theme-option" type="button" data-theme-choice="garden"><span class="kid-theme-swatch" aria-hidden="true"></span><span>عالم الطبيعة</span></button></div>';
    document.body.append(control);
    const toggle=control.querySelector('.kid-theme-toggle'),panel=control.querySelector('.kid-theme-panel'),options=[...panel.querySelectorAll('button')];
    function open(v){panel.hidden=!v;toggle.setAttribute('aria-expanded',String(v));}
    function select(v){if(!themes.includes(v))return;root.dataset.kidTheme=v;options.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===v)));try{localStorage.setItem(key,v);}catch(e){}}
    function language(){const en=root.lang==='en';toggle.querySelector('span').textContent=en?'Site colours':'ألوان الموقع';panel.querySelector('p').textContent=en?'Choose your colour world':'اختر عالمك اللوني';const labels=en?['Honey world','Ocean world','Nature world']:['عالم العسل','عالم المحيط','عالم الطبيعة'];options.forEach((b,i)=>b.lastElementChild.textContent=labels[i]);}
    select(chosen);language();new MutationObserver(language).observe(root,{attributes:true,attributeFilter:['lang']});
    toggle.addEventListener('click',()=>open(panel.hidden));options.forEach(b=>b.addEventListener('click',()=>select(b.dataset.themeChoice)));
    document.addEventListener('click',e=>{if(!control.contains(e.target))open(false);});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){open(false);toggle.focus();}});
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    document.addEventListener('pointerdown',e=>{if(reduced.matches||e.button!==0||!e.target.closest('button:not(:disabled),.button,.page-jump a,.gateway-card,.start-path-card'))return;const spark=document.createElement('span');spark.className='kid-click-spark';spark.style.left=e.clientX+'px';spark.style.top=e.clientY+'px';spark.setAttribute('aria-hidden','true');document.body.append(spark);spark.addEventListener('animationend',()=>spark.remove(),{once:true});setTimeout(()=>spark.remove(),800);},{passive:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
