(function(){
var d=document,root=d.documentElement,B=root.getAttribute('data-base')||'./';
try{var t=localStorage.getItem('ei-theme');if(t)root.setAttribute('data-theme',t)}catch(e){}
var tb=d.getElementById('theme');if(tb)tb.addEventListener('click',function(){var cur=root.getAttribute('data-theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');var n=cur==='dark'?'light':'dark';root.setAttribute('data-theme',n);try{localStorage.setItem('ei-theme',n)}catch(e){}});
d.querySelectorAll('.shots').forEach(function(s){s.addEventListener('keydown',function(e){if(e.key==='ArrowRight')s.scrollBy({left:240,behavior:'smooth'});if(e.key==='ArrowLeft')s.scrollBy({left:-240,behavior:'smooth'})})});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register(B+'sw.js').catch(function(){});
var feat=d.getElementById('featured'),rot=d.getElementById('rot');
if(feat&&rot){try{var cards=rot.content.children,n=cards.length,now=new Date(),day=Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()))/864e5),i=day%n;if(String(day)!==feat.getAttribute('data-day')){feat.innerHTML='';feat.appendChild(cards[i].cloneNode(true))}}catch(e){}}
d.querySelectorAll('.share').forEach(function(b){b.addEventListener('click',function(){var u=b.getAttribute('data-url'),t=b.getAttribute('data-title');if(navigator.share){navigator.share({title:t,text:b.getAttribute('data-text'),url:u}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(u).then(function(){var o=b.textContent;b.textContent=window.SHARED||'Link copied';setTimeout(function(){b.textContent=o},1800)})}else{prompt('Copy link',u)}})});
var TX=window.TXT||{};
var IDX=null,SYN=null,loading=null,SHARDS=0;
function load(onPart){
 if(IDX&&IDX.done){onPart&&onPart(IDX.rows,true);return}
 if(!loading){IDX={rows:[],done:false,cbs:[]};loading=fetch(B+'search-index.json').then(function(r){return r.json()}).then(function(m){SYN=m.synonyms||{};SHARDS=m.shards;var chain=Promise.resolve();
  for(var i=0;i<m.shards;i++)(function(i){chain=chain.then(function(){return fetch(B+'search-index-'+i+'.json').then(function(r){return r.json()}).then(function(rows){rows.forEach(prep);IDX.rows=IDX.rows.concat(rows);var last=i===m.shards-1;if(last)IDX.done=true;IDX.cbs.forEach(function(f){f(IDX.rows,last)})})})})(i);return chain}).catch(function(){IDX.done=true;IDX.cbs.forEach(function(f){f(IDX.rows,true)})})}
 if(onPart){IDX.cbs=[onPart];if(IDX.rows.length)onPart(IDX.rows,IDX.done)}
}
function norm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9 -]/g,' ').split(/\s+/).filter(Boolean)}
function prep(a){a._n=norm(a.n);a._t=norm(a.t);a._g=norm((a.g||[]).join(' '));a._c=norm(a.c.join(' '));a._d=norm(a.d);a._k=norm((a.ka||[]).join(' '));a._a=norm((a.al||[]).join(' '));a._full=a._n.join(' ');a._ex=[a._full].concat((a.ka||[]).map(function(x){return norm(x).join(' ')}),(a.al||[]).map(function(x){return norm(x).join(' ')}))}
function lev(a,b){if(Math.abs(a.length-b.length)>1)return 9;var m=[],i,j;for(i=0;i<=a.length;i++)m[i]=[i];for(j=0;j<=b.length;j++)m[0][j]=j;for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return m[a.length][b.length]}
function expand(w){var set={};set[w]=1;Object.keys(SYN||{}).forEach(function(k){var g=[k].concat(SYN[k]);if(g.indexOf(w)>-1||g.some(function(x){return x.length>3&&w.length>3&&x.indexOf(w)===0}))g.forEach(function(x){set[x]=1})});return Object.keys(set)}
var STOP='a an the for to of me find show give some game games app apps that like with and in on my i want need something good best'.split(' ');
function tokMatch(tok,w,nofuzzy){if(tok===w)return 3;if(tok.indexOf(w)===0||(w.length>3&&tok.indexOf(w)>-1))return 2;if(!nofuzzy&&w.length>=4&&tok.length>=4&&lev(tok,w)<=1)return 1;return 0}
var FIELDS=[['_n',6,'name'],['_k',8,'also known as'],['_a',6,'keyword'],['_g',4,'tag'],['_t',3,'subtitle'],['_c',3,'category'],['_d',1,'description']];
function score(app,wexp,likeApp,phrase){var s=0,why=[];
 if(phrase){for(var q=0;q<app._ex.length;q++)if(app._ex[q]===phrase){s+=30;why.push('name \u201c'+phrase+'\u201d');break}}
 wexp.forEach(function(ex,wi){var best=0,bw=null;ex.forEach(function(e,ei){FIELDS.forEach(function(f){var toks=app[f[0]];for(var i=0;i<toks.length;i++){var m=tokMatch(toks[i],e,ei>0);if(m){var v=m*f[1]*(ei===0?1:.6);if(v>best){best=v;bw={f:f[2],tok:toks[i],syn:ei>0,w:ex[0]}}}}})});s+=best;if(bw)why.push(bw.syn?'\u201c'+bw.w+'\u201d \u2248 '+bw.f+' \u201c'+bw.tok+'\u201d':bw.f+' \u201c'+bw.tok+'\u201d')});
 if(likeApp&&app.s!==likeApp.s){var shared=app.g.filter(function(x){return likeApp.g.indexOf(x)>-1}),sc=app.c.filter(function(x){return likeApp.c.indexOf(x)>-1});s+=shared.length*4+sc.length*8;if(shared.length||sc.length)why.push('like '+likeApp.n+': '+sc.concat(shared).slice(0,3).join(', '))}return{s:s,why:why}}
// run: free text (may be empty when only filters are set), filters {k,st,ci,lv,max,min,kind,cat,slugs}
function run(rows,q,nl,F){var words=norm(q),likeApp=null,kind=F.kind||F.k||null;
 var m=q.toLowerCase().match(/like\s+(.+)$/);if(m){var nm=norm(m[1]).join(' ');likeApp=rows.filter(function(a){return a._full===nm||a._full.indexOf(nm)>-1})[0]||null}
 if(nl){if(/\bgames?\b/.test(q.toLowerCase())&&!kind)kind='game';if(/\bapps?\b|tool|utility/.test(q.toLowerCase())&&!kind)kind='app';words=words.filter(function(w){return STOP.indexOf(w)<0});if(likeApp)words=words.filter(function(w){return likeApp._n.indexOf(w)<0})}
 var slugs=F.slugs?F.slugs.reduce(function(o,x){o[x]=1;return o},{}):null;
 var pool=rows.filter(function(a){if(kind&&a.k!==kind)return false;if(F.cat&&a.ci.indexOf(F.cat)<0)return false;if(F.ci&&a.ci.indexOf(F.ci)<0)return false;if(slugs&&!slugs[a.s])return false;if(F.st!==undefined&&F.st!==''&&String(a.st)!==String(F.st))return false;if(F.max!==undefined&&a.st>F.max)return false;if(F.min!==undefined&&a.st<F.min)return false;if(F.lv&&a.lv!==F.lv)return false;return true});
 var phrase=norm(q).join(' ');var wexp=words.map(expand);
 if(!words.length&&!likeApp)return{list:pool,like:null,browse:true};
 var list=[];pool.forEach(function(a){var r=score(a,wexp,likeApp,phrase);if(r.s>0)list.push({a:a,w:r.why,s:r.s})});
 list.sort(function(x,y){return y.s-x.s||x.a.st-y.a.st});
 return{list:list.slice(0,1000).map(function(x){var o=Object.create(x.a);o.why=x.w;return o}),like:likeApp,total:list.length}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function ng(h){h=((Math.round(h)%360)+360)%360;return h>28&&h<80?(h<54?14:112):h}
function hv(a){var h=a.h==null?232:a.h,o=a.o||1;return'--h1:'+ng(h)+';--h2:'+ng(h+o*38)+';--h3:'+ng(h-o*50)+';--h4:'+ng(h+o*62)}
function tile(a){var ic=a.i?'<img class="icon" src="'+B+esc(a.i)+'" alt="" width="64" height="64" loading="lazy" decoding="async">':(a.f?'<span class="gi" style="--s:64px;--a:'+esc(a.a)+';--d:'+esc(a.d)+';'+hv(a)+';--k:'+(a.k2||0)+'deg" aria-hidden="true"><img src="'+B+'m/'+esc(a.f)+'-s.webp" alt="" width="64" height="64" loading="lazy" decoding="async"></span>':'<span class="icon mono" style="--a:'+esc(a.a||'#5b4be8')+'" aria-hidden="true">'+esc(a.m||a.n.charAt(0))+'</span>');var aka=(a.ka||[]).filter(function(x){return a.n.toLowerCase().indexOf(x.toLowerCase())<0})[0];var st=a.st>2?2:a.st,badge='<span class="badge rib r'+st+'">'+esc(st===0?(TX.live||'Live'):st===1?TX.review:TX.soon)+'</span>';return'<a class="tile t'+st+'"'+(a.a?' style="--a:'+esc(a.a)+(a.d?';--d:'+esc(a.d)+';'+hv(a):'')+'"':'')+' href="'+B+'app/'+esc(a.s)+'/">'+ic+'<span class="t"><b>'+esc(a.n)+'</b><small>'+(aka?'<i class="aka">'+esc(aka)+'</i> \u00b7 ':'')+esc(a.t)+'</small>'+(a.why&&a.why.length?'<em class="why">'+esc((window.WHY||'Matched')+': '+a.why.slice(0,2).join('; '))+'</em>':'')+'<span class="meta">'+(a.sj?'<span class="sj">'+esc(a.sj)+'</span>':'')+badge+'</span></span></a>'}
var PG=60;
function windowPager(cur,total,go){if(total<2)return null;var nav=d.createElement('nav');nav.className='pager';nav.setAttribute('aria-label','Pages');
 function a(n,txt,cls){var el=d.createElement('a');el.href='#p'+n;el.className='pg'+(cls?' '+cls:'');el.textContent=txt;if(n===cur&&!cls){el.className+=' cur';el.setAttribute('aria-current','page')}el.addEventListener('click',function(e){e.preventDefault();go(n)});return el}
 if(cur>1)nav.appendChild(a(cur-1,'\u2039 '+(TX.prev||'Previous'),'step'));
 var set={1:1};set[total]=1;for(var k=cur-2;k<=cur+2;k++)if(k>=1&&k<=total)set[k]=1;var nums=Object.keys(set).map(Number).sort(function(x,y){return x-y}),prev=0;
 nums.forEach(function(n){if(prev&&n-prev>1){var g=d.createElement('span');g.className='gap';g.textContent='\u2026';nav.appendChild(g)}nav.appendChild(a(n,String(n)));prev=n});
 if(cur<total)nav.appendChild(a(cur+1,(TX.next||'Next')+' \u203a','step'));
 var of=d.createElement('span');of.className='pgof';of.textContent=(TX.page||'Page')+' '+cur+' '+(TX.of||'of')+' '+total;nav.appendChild(of);return nav}
function renderList(res,list,pgEl,countEl,page,go){var n=list.length,pages=Math.max(1,Math.ceil(n/PG));page=Math.min(Math.max(1,page),pages);
 res.innerHTML=n?list.slice((page-1)*PG,page*PG).map(tile).join(''):'<p>'+esc(window.NO_RESULTS||'Nothing matched.')+'</p>';
 pgEl.innerHTML='';var pn=windowPager(page,pages,go);if(pn)pgEl.appendChild(pn);
 var pgTop=pgEl.parentNode&&pgEl.parentNode.querySelector('.pgtop');if(pgTop){pgTop.innerHTML='';var pt=windowPager(page,pages,go);if(pt)pgTop.appendChild(pt)}
 if(countEl)countEl.textContent=n+' '+(n===1?(TX.match||'match'):(TX.matches||'matches'))}
// pager "jump to page" box on static pages
d.querySelectorAll('nav.pager[data-tpl]').forEach(function(nv){var f=nv.querySelector('.jump');if(!f)return;f.hidden=false;f.addEventListener('submit',function(e){e.preventDefault();var n=parseInt(f.querySelector('input').value,10),t=+nv.getAttribute('data-total');if(!(n>=1))return;n=Math.min(n,t);location.href=nv.getAttribute('data-tpl').replace('{n}',n).replace(/page\/1\/$/,'')})});
// ---- list search (scoped to one listing) ----
function readF(form){var F={};try{F=JSON.parse(form.getAttribute('data-scope')||'{}')}catch(e){}var base=JSON.parse(JSON.stringify(F));form.querySelectorAll('select[data-f]').forEach(function(s){if(s.value!=='')F[s.getAttribute('data-f')]=s.value});if(base.max!==undefined&&F.st!==undefined&&F.st!==''){delete F.max;delete F.min}return F}
var lform=d.querySelector('form.lsearch:not(#sform)');
if(lform){var lin=lform.querySelector('input[type=search]'),lbase=d.getElementById('lbase'),lres=d.getElementById('lsres'),lr=lres.querySelector('.results'),lpg=lres.querySelector('.pgslot'),lcount=d.querySelector('p.count'),lcount0=lcount&&lcount.textContent,ltimer,lpage=1,llist=[];
 function lgo(n){lpage=n;renderList(lr,llist,lpg,lcount,n,lgo);lres.scrollIntoView&&0}
 function lrun(){var q=lin.value.trim(),F=readF(lform),active=q||lform.querySelector('select[data-f]')&&Array.prototype.some.call(lform.querySelectorAll('select[data-f]'),function(s){return s.value!==''});
  if(!active){lbase.hidden=false;lres.hidden=true;if(lcount)lcount.textContent=lcount0;return}
  lbase.hidden=true;lres.hidden=false;load(function(rows,done){var r=run(rows,q,false,F);llist=r.list;lpage=1;renderList(lr,llist,lpg,lcount,1,lgo);if(!done&&lcount)lcount.textContent+=' \u2026'})}
 lin.addEventListener('input',function(){clearTimeout(ltimer);ltimer=setTimeout(lrun,140)});lform.addEventListener('change',lrun);lform.addEventListener('submit',function(e){e.preventDefault();lrun()});
 var lq=new URLSearchParams(location.search).get('q');if(lq){lin.value=lq;lrun()}
 lin.addEventListener('focus',function(){load()},{once:true})}
// ---- search page ----
var form=d.getElementById('sform');if(!form)return;
var input=d.getElementById('q'),out=d.getElementById('results'),ans=d.getElementById('answer'),scount=d.getElementById('scount'),spg=d.getElementById('spg'),stimer,slist=[],lastNl=false;
function show(list,text,page){ans.hidden=!text;ans.textContent=text||'';slist=list;renderList(out,slist,spg,scount,page||1,function(n){show(slist,text,n);var u=new URL(location.href);u.searchParams.set('p',n);history.replaceState(null,'',u)})}
function askRemote(q){var ep=window.ASK_ENDPOINT;if(!ep)return Promise.reject();var c=new AbortController(),to=setTimeout(function(){c.abort()},4000);return fetch(ep,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:q,locale:'en'}),signal:c.signal}).then(function(r){clearTimeout(to);if(!r.ok)throw 0;return r.json()})}
function anyFilter(){return Array.prototype.some.call(form.querySelectorAll('select[data-f]'),function(s){return s.value!==''})}
function go(q,nl,page){q=q.trim();var F=readF(form);if(!q&&!anyFilter()){out.innerHTML='';spg.innerHTML='';scount.textContent='';ans.hidden=true;return}
 var u=new URL(location.href);if(q)u.searchParams.set('q',q);else u.searchParams.delete('q');form.querySelectorAll('select[data-f]').forEach(function(s){if(s.value)u.searchParams.set(s.getAttribute('data-f'),s.value);else u.searchParams.delete(s.getAttribute('data-f'))});if(nl)u.searchParams.set('ask','1');history.replaceState(null,'',u);
 if(nl&&window.ASK_ENDPOINT&&q){load(function(rows,done){if(!done)return;askRemote(q).then(function(j){var by={};rows.forEach(function(a){by[a.s]=a});var r=(j.slugs||[]).map(function(s){return by[s]}).filter(Boolean);if(!r.length)throw 0;show(r,j.answer)}).catch(function(){var r=run(rows,q,true,F);show(r.list,r.like?'Because you like '+r.like.n+':':'')})});return}
 load(function(rows,done){var r=run(rows,q,nl,F);show(r.list,nl&&r.like?'Because you like '+r.like.n+':':'',page);if(!done)scount.textContent+=' \u2026'})}
input.addEventListener('input',function(){clearTimeout(stimer);stimer=setTimeout(function(){go(input.value,false)},140)});
form.addEventListener('change',function(){go(input.value,lastNl)});
form.addEventListener('submit',function(e){e.preventDefault();lastNl=true;go(input.value,true)});
d.querySelectorAll('.sugg button').forEach(function(b){b.addEventListener('click',function(){input.value=b.textContent;lastNl=true;go(b.textContent,true)})});
var sp=new URLSearchParams(location.search);['k','st','ci','lv'].forEach(function(k){var v=sp.get(k),sel=form.querySelector('select[data-f='+k+']');if(v&&sel)sel.value=v});
var p=sp.get('q');lastNl=sp.get('ask')==='1';if(p){input.value=p;go(p,lastNl,parseInt(sp.get('p'),10)||1)}else if(anyFilter())go('',false);
input.addEventListener('focus',function(){load()},{once:true});
})();
