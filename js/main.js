/*
 * Lê Văn Thiết — interactions and motion
 * Vanilla JavaScript implementation: no build step and no external JS dependency.
 * All original data-* hooks in index.html are preserved.
 */

(()=>{
 const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
 // Keep original remote images, including data-bg desktop/mobile previews.
 $$('[data-bg]').forEach(el=>{const url=el.getAttribute('data-bg');if(url)el.style.setProperty('--prod-bg',`url("${url}")`)});
 $$('[data-bg-sm]').forEach(el=>{if(!el.style.getPropertyValue('--prod-bg'))el.style.setProperty('--prod-bg',`url("${el.getAttribute('data-bg-sm')}")`)});
 $$('[data-bg]').forEach(el=>{if(el.classList.contains('prod-phone'))el.style.setProperty('--prod-phone',`url("${el.getAttribute('data-bg')}")`)});
 // Reveal sections and cards on scroll.
 const revealTargets=$$('.about__text,.portrait,.svc-card,.exp__item,.prod,.tq-card,.tq-m,.cc-area,.cc-info');
 revealTargets.forEach(el=>el.classList.add('reveal'));
 const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target)}}),{threshold:.12});revealTargets.forEach(el=>io.observe(el));
 const head=$('[data-head]'),top=$('[data-totop]');
 const scrollState=()=>{const y=scrollY;head?.classList.toggle('scrolled',y>40);top?.classList.toggle('show',y>650)};
 addEventListener('scroll',scrollState,{passive:true});scrollState();top?.addEventListener('click',()=>scrollTo({top:0,behavior:'smooth'}));
 // Mobile overlay menu.
 const sheet=$('[data-sheet]'),open=$('[data-menu-btn]'),close=$('[data-menu-close]');
 const closeMenu=()=>{sheet?.classList.remove('open');open?.setAttribute('aria-expanded','false');document.body.style.overflow=''};
 open?.addEventListener('click',()=>{sheet?.classList.add('open');open.setAttribute('aria-expanded','true');document.body.style.overflow='hidden'});close?.addEventListener('click',closeMenu);
 $$('[data-go],.sheet__link').forEach(a=>a.addEventListener('click',closeMenu));
 // Desktop service selector advances with scroll; mobile cards remain readable.
 const svcItems=$$('[data-svc-item]'),svcImgs=$$('[data-svc-img]'),svcDots=$$('[data-svc-dot]'),svcNums=$$('[data-svc-num]');
 if(svcItems.length){const serviceObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){const i=svcItems.indexOf(e.target);svcItems.forEach((x,n)=>x.style.display=n===i?'block':'none');svcImgs.forEach((x,n)=>{x.style.opacity=n===i?'1':'0';x.style.transform=n===i?'scale(1)':'scale(.85)'});svcDots.forEach((x,n)=>x.parentElement.classList.toggle('active',n===i));svcNums.forEach((x,n)=>x.style.color=n===i?'#c5ff4a':'')}}),{threshold:.55});svcItems.forEach(x=>serviceObserver.observe(x));}
 // Counter animation.
 const countIO=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){const el=e.target,target=+el.dataset.count;let start=0;const duration=1100,t0=performance.now();const step=t=>{const p=Math.min(1,(t-t0)/duration);el.textContent=Math.round(target*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step);countIO.unobserve(el)}}),{threshold:.8});$$('[data-count]').forEach(x=>countIO.observe(x));
 // Current section highlight.
 const sections=$$('main section[id]');const navIO=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){$$('.nav__link').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+e.target.id))}}),{rootMargin:'-35% 0px -55% 0px'});sections.forEach(s=>navIO.observe(s));
 // Lazy-friendly backgrounds on project mockups and image placeholders.
 $$('[data-bg]').forEach(el=>{if(el.classList.contains('prod-shot'))el.style.backgroundImage=`url("${el.dataset.bg}")`;if(el.classList.contains('prod-phone'))el.style.backgroundImage=`url("${el.dataset.bg}")`});
 document.documentElement.setAttribute('data-ready','1');
})();
