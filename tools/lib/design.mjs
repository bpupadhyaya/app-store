// Marketing design layer: glossy 3D icon tiles and rich detail pages. Hooks into tools/build.mjs with small calls.
// All art is a shared pre-rendered 3D library (site/m/*.webp) plus CSS; nothing per app is stored as an image.
import { familyOf, look, hash, hueAccent, hueVars } from './art.mjs';
const hueNames = null;
export function createDesign({ esc, md, S, STR, catById, kindOf, isPh, avail }) {
  const AV = avail && avail.size ? [...avail].sort() : null;
  const pick = f => !AV || AV.includes(f) ? f : AV[hash(f) % AV.length];
  const catNames = a => (a.categories || []).map(c => (catById[c] || {}).name || c);
  const famOf = a => a._fam || (a._fam = pick(familyOf(a.name, a.subtitle, a.tags, catNames(a))));
  const lookOf = a => a._look || (a._look = look(a.slug, a.accent));
  const subjOf = a => { const cs = (a.categories || []).map(c => catById[c]).filter(Boolean); return (cs.find(c => c.group === 'subject') || cs[0] || {}).name || ''; };
  const isLearning = a => kindOf(a) === 'app' && (a.categories || []).some(c => c === 'education' || (catById[c] || {}).group === 'subject');
  // glossy 3D icon (shared 3D motif over an accent-driven mesh backdrop)
  function gi(a, size = 64, eager) {
    const l = lookOf(a), f = famOf(a), v = size > 96 ? 'icon' : 's';
    return `<span class="gi" style="--s:${size}px;--a:${esc(l.a)};--d:${l.d};${hueVars(l)};--k:${l.k}deg" aria-hidden="true"><img src="__R__m/${f}-${v}.webp" alt="" width="${size}" height="${size}"${eager ? '' : ' loading="lazy"'} decoding="async"></span>`;
  }
  const stName = st => st === 0 ? STR('live', 'Live') : st === 1 ? S.inReview : S.comingSoon;
  const rib = a => `<span class="badge rib r${a._st > 2 ? 2 : a._st}">${stName(a._st)}</span>`;
  function tile(a, iconHtml, akaHtml) {
    const sj = subjOf(a);
    return `<a class="tile t${a._st > 2 ? 2 : a._st}" style="--a:${esc(lookOf(a).a)};--d:${lookOf(a).d};${hueVars(lookOf(a))}" href="__R__app/${a.slug}/">${iconHtml}<span class="t"><b>${esc(a.name)}</b><small>${akaHtml}${esc(a.subtitle)}</small><span class="meta">${sj ? `<span class="sj">${esc(sj)}</span>` : ''}${rib(a)}</span></span></a>`;
  }
  const title = t => t.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const ICONS = { learn: '<path d="M4 5.5C7 4 10 4 12 6c2-2 5-2 8-.5V19c-3-1.5-6-1.5-8 .5-2-2-5-2-8-.5z"/><path d="M12 6v13.5"/>', quiz: '<circle cx="12" cy="12" r="8.5"/><path d="M9.2 9.5a2.9 2.9 0 1 1 4.3 2.5c-.9.5-1.5 1-1.5 2M12 17.2h.01"/>', explain: '<path d="M5 5h14v10H10l-4 4v-4H5z"/><path d="M8.5 9h7M8.5 12h4.5"/>', adapt: '<path d="M4 17l5-5 4 3 7-8"/><path d="M15 7h5v5"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>', phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>', share: '<path d="M12 4v11M8 8l4-4 4 4M5 13v6h14v-6"/>' };
  const ic = k => `<svg class="li" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`;
  // CSS-only illustrative device UI, labelled honestly
  function mock(a, kind) {
    const learn = isLearning(a), game = kind === 'game';
    const body = game
      ? `<div class="m-grid">${Array.from({ length: 16 }, (_, i) => `<i style="--n:${(i * 7 + a.slug.length) % 5}"></i>`).join('')}</div><div class="m-bar"><i></i></div><div class="m-row"><span></span><span></span><span></span></div>`
      : `${learn ? `<div class="m-seg"><i class="on">Classical</i><i>Real-World</i></div>` : ''}<div class="m-card"><span class="m-line w60"></span><span class="m-line w90"></span><span class="m-line w40"></span></div><div class="m-q"><span class="m-opt"></span><span class="m-opt ok"></span><span class="m-opt"></span></div><div class="m-bar"><i></i></div>`;
    return `<div class="dev phone" aria-hidden="true"><div class="scr"><div class="m-top">${gi(a, 28, 1)}<b>${esc(a.name.split(':')[0])}</b></div>${body}</div></div>`;
  }
  function tabletMock(a, kind) {
    return `<div class="dev tablet" aria-hidden="true"><div class="scr"><div class="m-top">${gi(a, 28, 1)}<b>${esc(a.name.split(':')[0])}</b></div><div class="m-split"><div class="m-side"><span></span><span class="on"></span><span></span><span></span></div><div class="m-main"><div class="m-card"><span class="m-line w60"></span><span class="m-line w90"></span><span class="m-line w70"></span></div><div class="m-chart"><img src="__R__m/${famOf(a)}-icon.webp" alt="" width="160" height="160" loading="lazy"></div><div class="m-bar"><i></i></div></div></div></div></div>`;
  }
  function detail(a, c) {
    const { iconHtml, shotsHtml, heroImg, like, more, notify, share, info, storeBtns, row, sec, shots, akaline } = c;
    const l = lookOf(a), fam = famOf(a), kind = kindOf(a), learning = isLearning(a), ph = isPh(a), live = a._st === 0, sj = subjOf(a);
    const facts = [a.price, a.ageRating ? `${S.age} ${a.ageRating}` : '', [a.ios.status !== 'soon' || a.android.status !== 'soon' || true ? 'iPhone, iPad & Android' : ''][0]].filter(Boolean);
    const orbs = Array.from({ length: 7 }, (_, i) => { const h = (l.seed >>> (i * 3)) & 255; return `<i class="o o${i % 3}" style="--x:${(h * 7) % 100}%;--y:${(h * 13 + i * 31) % 92}%;--z:${26 + (h % 70)}px;--d:${5 + (h % 7)}s;--dl:-${h % 6}s"></i>`; }).join('');
    const hero = `<section class="dh" style="--a:${esc(l.a)};--d:${l.d};${hueVars(l)};--k:${l.k}deg"><div class="dh-bg" aria-hidden="true"><span class="mesh"></span><span class="grid"></span>${orbs}<img class="dh-art" src="__R__m/${fam}-hero.webp" alt="" width="1280" height="800" fetchpriority="high" decoding="async"></div>
<div class="dh-in"><div class="dh-txt"><p class="dh-kick">${rib(a)}${sj ? `<span class="chip-s">${esc(sj)}</span>` : ''}${kind === 'game' ? `<span class="chip-s">${esc(S.games)}</span>` : ''}</p><h1>${esc(a.name)}</h1><p class="dh-sub">${esc(a.subtitle)}</p>${akaline}<p class="dh-short">${esc(a.shortDescription)}</p><div class="btns dh-cta">${storeBtns(a)}</div><div class="btns sec2">${live ? '' : notify}${share}</div><ul class="dh-facts">${facts.map(f => `<li>${ic('check')}${esc(f)}</li>`).join('')}</ul></div>
<div class="dh-vis" aria-hidden="true"><div class="dh-icon">${iconHtml(a, 176, 1)}</div></div></div></section>`;
    // what you will learn / features
    const bullets = (a.longDescription || '').split('\n').filter(x => /^\s*[-*] /.test(x)).map(x => x.replace(/^\s*[-*] /, '').replace(/\*\*/g, '')).slice(0, 6);
    const GEN = new Set(['course', 'study', 'quiz', 'quizzes', 'practice', 'exam', 'test', 'tests', 'adaptive learning', 'adaptive', 'explanations', 'undergraduate', 'graduate', 'lesson', 'lessons', 'revision', 'mock', 'offline', 'no-account', 'no-timers', 'free', 'ads', 'daily-challenge', 'relaxing', 'tracker', 'hl', 'sl']); let tags = (a.tags || []).filter(t => t.length > 2 && !GEN.has(t.toLowerCase()) && !/^(learn|study|practice|practise|master|course) /i.test(t)).slice(0, 12); if (tags.length < 3) tags = [];
    const learnTitle = learning ? STR('learnTitle', 'What you will learn') : kind === 'game' ? STR('featTitle', 'What is inside') : STR('doTitle', 'What it does');
    const learn = tags.length ? `<section class="dp rv"><h2>${learnTitle}</h2><div class="lt-grid">${tags.map((t, i) => `<a class="lt" style="--i:${i}" href="__R__search/?q=${encodeURIComponent(t)}"><span class="lt-n">${String(i + 1).padStart(2, '0')}</span><b>${esc(title(t))}</b></a>`).join('')}</div></section>` : '';
    const hl = bullets.length ? `<section class="dp rv"><h2>${STR('highlights', 'Highlights')}</h2><ul class="hl">${bullets.map(b => `<li>${ic('bolt')}<span>${esc(b)}</span></li>`).join('')}</ul></section>` : '';
    // how it works (learning apps)
    const how = learning ? `<section class="dp rv"><h2>${STR('howTitle', 'How it works')}</h2>
<ol class="flow"><li>${ic('learn')}<b>${STR('h1', 'Learn')}</b><span>${STR('h1t', 'Study a topic in small, clear steps.')}</span></li><li>${ic('quiz')}<b>${STR('h2', 'Check')}</b><span>${STR('h2t', 'Short quizzes and tests show what you know.')}</span></li><li>${ic('explain')}<b>${STR('h3', 'Understand')}</b><span>${STR('h3t', 'Every answer comes with a full explanation.')}</span></li><li>${ic('adapt')}<b>${STR('h4', 'Adapt')}</b><span>${STR('h4t', 'The app picks your next questions and lessons from your results.')}</span></li></ol>
<div class="views"><div class="vw"><span class="vw-t">Classical</span><p>${STR('vc', 'The course in syllabus order, with frequent short quizzes and tests that adapt to you.')}</p></div><div class="vw rw"><span class="vw-t">Real-World</span><p>${STR('vr', 'The same ideas as job-style problems, chosen weakest-first so each job strengthens you.')}</p></div></div>
<figure class="path" aria-label="${STR('pathLabel', 'Illustrative learning path')}"><div class="path-line"><i></i></div><ol><li><span>1</span>${STR('p1', 'Start')}</li><li><span>2</span>${STR('p2', 'Foundation')}</li><li><span>3</span>${STR('p3', 'Core')}</li><li><span>4</span>${STR('p4', 'Stretch')}</li><li><span>5</span>${STR('p5', 'Mastery')}</li></ol><figcaption>${STR('pathCap', 'Illustration of a learning path.')}</figcaption></figure></section>` : '';
    // device scene
    const real = shots.length > 0;
    const scene = real ? `<section class="dp rv"><h2>${S.screenshots}</h2>${shotsHtml}</section>` : `<section class="dp rv scene-s"><h2>${STR('sceneTitle', 'A look at the app')}</h2><div class="scene">${tabletMock(a, kind)}${mock(a, kind)}</div><p class="illu">${STR('illu', 'Illustration of the kind of screens in the app. Not a screenshot; real screenshots appear when the app is live.')}</p></section>`;
    const faq = [];
    faq.push([STR('qFree', 'Is it free?'), `${a.price}. ${a.monetization}.${/with ads/i.test(a.monetization) && !/one-time/i.test(a.monetization) ? ' ' + S.adNote : ''}`]);
    faq.push([STR('qDevices', 'Which devices?'), `${S.appStore}: ${a.ios.status === 'live' ? STR('live', 'Live') : a.ios.status === 'review' ? S.inReview : S.comingSoon}. ${S.googlePlay}: ${a.android.status === 'live' ? STR('live', 'Live') : a.android.status === 'review' ? S.inReview : S.comingSoon}.`]);
    if (!live) faq.push([STR('qWhen', 'When can I get it?'), STR('aWhen', 'The store buttons appear on this page as soon as the app is live. Use the email button to hear when it is out.')]);
    if (learning) faq.push([STR('qViews', 'What are Classical and Real-World?'), STR('aViews', 'Two ways through the same material. Classical follows the syllabus with quizzes and tests. Real-World poses the ideas as job-style problems, chosen weakest-first.')]);
    if (a.privacyUrl) faq.push([STR('qPriv', 'Where is the privacy policy?'), `<a href="${esc(a.privacyUrl)}" rel="noopener">${S.privacy}</a>`]);
    const faqHtml = `<section class="dp rv"><h2>FAQ</h2><div class="faq">${faq.map(([q, an]) => `<details><summary>${esc(q)}</summary><p>${an.startsWith('<a') ? an : esc(an)}</p></details>`).join('')}</div></section>`;
    const prose = `<div class="two rv"><div class="prose"><h2>${S.description}</h2>${md(a.longDescription)}<p class="callout">${esc(a.monetization)}.${/with ads/i.test(a.monetization) && !/one-time/i.test(a.monetization) ? ' ' + S.adNote : ''}</p>${a.editorial?.story ? `<h2>${esc(a.editorial.headline || '')}</h2>${md(a.editorial.story)}` : ''}${a.whatsNew ? `<h2>${S.whatsNew}</h2>${md(a.whatsNew)}` : ''}</div>
<aside><h2>${S.info}</h2><dl class="info">${info}</dl><p>${a.privacyUrl ? `<a href="${esc(a.privacyUrl)}" rel="noopener">${S.privacy}</a>` : ''}${a.supportUrl ? ` &middot; <a href="${esc(a.supportUrl)}" rel="noopener">${S.support}</a>` : ''}</p></aside></div>`;
    const cta = live ? storeBtns(a) : notify;
    const sticky = `<div class="sticky-cta" hidden>${iconHtml(a, 40, 1)}<span class="sc-t"><b>${esc(a.name.split(':')[0])}</b><small>${live ? esc(a.price) : S.comingSoon}</small></span><span class="sc-b">${cta}</span></div>`;
    return `${hero}${heroImg}${learn}${scene}${how}${hl}${prose}${faqHtml}${like.length ? sec(S.related, row(like)) : ''}${more.length ? sec(S.moreFrom, row(more), `<a href="__R__developer/">${S.allApps}</a>`) : ''}${sticky}`;
  }
  // page banner with generated 3D art (Today, Games, Apps, categories, lists). key: stable seed; hue: optional 0-360; fams: optional motif families
  function banner(title, ledeHtml = '', key = '', { hue, fams, kicker = '' } = {}) {
    const h = hash(key || title), lk = look(key || title, hueAccent(hue ?? (h % 300 + 180) % 360)), list = (fams && fams.length ? fams : [familyOf(title, ledeHtml.replace(/<[^>]+>/g, ' '), [], [])]).map(pick);
    const art = list.slice(0, 3).map((f, i) => `<img class="pb-art pa${i}" src="__R__m/${f}-${i ? 's' : 'hero'}.webp" alt="" width="${i ? 160 : 1100}" height="${i ? 160 : 688}" decoding="async"${i ? ' loading="lazy"' : ''}>`).join('');
    const orbs = Array.from({ length: 4 }, (_, i) => { const x = (h >>> (i * 4)) & 255; return `<i class="o o${i % 3}" style="--x:${(x * 7) % 90}%;--y:${(x * 11) % 80}%;--z:${24 + x % 50}px;--d:${5 + x % 6}s;--dl:-${x % 5}s"></i>`; }).join('');
    return `<header class="pb" style="--a:${esc(lk.a)};--d:${lk.d};${hueVars(lk)};--k:${lk.k}deg"><span class="mesh" aria-hidden="true"></span>${orbs}${art}<div class="pb-in">${kicker ? `<p class="kicker">${esc(kicker)}</p>` : ''}<h1>${title}</h1>${ledeHtml ? `<p class="lede">${ledeHtml}</p>` : ''}</div></header>`;
  }
  return { banner, gi, tile, rib, detail, famOf, lookOf, subjOf, isLearning };
}
