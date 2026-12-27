(function(){
var d=document,root=d.documentElement,fine=matchMedia('(hover:hover) and (pointer:fine)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// pointer tilt + specular highlight on tiles (event delegation, one rAF per move)
if(fine&&!calm){var raf=0,cur=null,px=0,py=0;
 d.addEventListener('pointermove',function(e){var t=e.target.closest&&e.target.closest('.tile');if(cur&&cur!==t){cur.style.setProperty('--rx','0deg');cur.style.setProperty('--ry','0deg');}cur=t;if(!t)return;px=e.clientX;py=e.clientY;if(raf)return;raf=requestAnimationFrame(function(){raf=0;if(!cur)return;var r=cur.getBoundingClientRect(),x=(px-r.left)/r.width,y=(py-r.top)/r.height;cur.style.setProperty('--ry',((x-.5)*8).toFixed(2)+'deg');cur.style.setProperty('--rx',((.5-y)*6).toFixed(2)+'deg');cur.style.setProperty('--mx',(x*100).toFixed(0)+'%');cur.style.setProperty('--my',(y*100).toFixed(0)+'%')})},{passive:true});
 d.addEventListener('pointerleave',function(){if(cur){cur.style.setProperty('--rx','0deg');cur.style.setProperty('--ry','0deg')}},true);
 // hero parallax
 var dh=d.querySelector('.dh');if(dh){var hr=0,hx=0,hy=0;dh.addEventListener('pointermove',function(e){var r=dh.getBoundingClientRect();hx=(e.clientX-r.left)/r.width-.5;hy=(e.clientY-r.top)/r.height-.5;if(hr)return;hr=requestAnimationFrame(function(){hr=0;dh.style.setProperty('--mx',hx.toFixed(3));dh.style.setProperty('--my',hy.toFixed(3))})},{passive:true});dh.addEventListener('pointerleave',function(){dh.style.setProperty('--mx',0);dh.style.setProperty('--my',0)})}
}
// screenshot lightbox
var shots=[].slice.call(d.querySelectorAll('.shots img'));
if(shots.length&&d.createElement('dialog').showModal){var dl=d.createElement('dialog');dl.className='lb';dl.innerHTML='<div class="lb-in"><img alt=""><button class="x" type="button" aria-label="Close">\u00d7</button><button class="pv" type="button" aria-label="Previous">\u2039</button><button class="nx" type="button" aria-label="Next">\u203a</button></div>';d.body.appendChild(dl);var im=dl.querySelector('img'),i=0;
 function show(n){i=(n+shots.length)%shots.length;var s=shots[i];im.src=s.currentSrc||s.src;im.alt=s.alt}
 shots.forEach(function(s,n){s.tabIndex=0;s.setAttribute('role','button');s.addEventListener('click',function(){show(n);dl.showModal()});s.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();show(n);dl.showModal()}})});
 dl.querySelector('.x').onclick=function(){dl.close()};dl.querySelector('.pv').onclick=function(){show(i-1)};dl.querySelector('.nx').onclick=function(){show(i+1)};dl.addEventListener('click',function(e){if(e.target===dl||e.target.classList.contains('lb-in'))dl.close()});dl.addEventListener('keydown',function(e){if(e.key==='ArrowRight')show(i+1);if(e.key==='ArrowLeft')show(i-1)})}
// sticky CTA on phones: show once the hero buttons scroll out of view
var sc=d.querySelector('.sticky-cta'),hc=d.querySelector('.dh-cta');
if(sc&&hc&&'IntersectionObserver' in window){new IntersectionObserver(function(en){sc.hidden=en[0].isIntersecting||en[0].boundingClientRect.top>0},{threshold:0}).observe(hc)}
})();
