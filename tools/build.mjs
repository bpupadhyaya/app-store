#!/usr/bin/env node
// Zero-dependency static generator. Writes dist/. Incremental: a file is rewritten only if its bytes changed.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { loadCatalog, ROOT } from './lib/catalog.mjs';
import { createDesign } from './lib/design.mjs';
import { imageInfo, srcset, ogImages, HAVE_CWEBP, HAVE_OG, dims } from './lib/images.mjs';
const sample = process.argv.includes('--sample');
const cat = loadCatalog({ sample });
const DIST = path.join(ROOT, 'dist');
// i18n scaffold: `--locale xx` (or LOCALE=xx) merges site/strings/xx.json over English and overlays catalog/i18n/xx/<slug>.json
// (shortDescription, longDescription, whatsNew, subtitle, screenshot captions) onto each app. Default: config.locale (en).
const li = process.argv.indexOf('--locale'); const LOCALE = (li > -1 ? process.argv[li + 1] : process.env.LOCALE) || cat.config.locale;
const rdj = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return {}; } };
const S = { ...rdj(path.join(ROOT, 'site', 'strings', 'en.json')), ...(LOCALE !== 'en' ? rdj(path.join(ROOT, 'site', 'strings', LOCALE + '.json')) : {}) };
cat.config.locale = LOCALE;
if (LOCALE !== 'en') for (const a of cat.apps) { const o = rdj(path.join(ROOT, 'catalog', 'i18n', LOCALE, a.slug + '.json')); for (const k of ['subtitle', 'shortDescription', 'longDescription', 'whatsNew']) if (o[k]) a[k] = o[k]; (o.captions || []).forEach((c, i) => { if (a.screenshots?.[i] && c) a.screenshots[i].caption = c; }); }
const SITE = cat.config.siteUrl;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const catById = Object.fromEntries(cat.categories.map(c => [c.id, c]));
const bySlug = Object.fromEntries(cat.apps.map(a => [a.slug, a]));
const kindOf = a => a._kind || (a._kind = (catById[a.categories[0]] || {}).kind || 'app');
// ---- ranking: live first, then in review, then coming soon (real cards), then placeholders; newest first inside a rank ----
const isPh = a => !!a.placeholder;
const stOf = a => a.ios.status === 'live' || a.android.status === 'live' ? 0 : a.ios.status === 'review' || a.android.status === 'review' ? 1 : isPh(a) ? 3 : 2;
for (const a of cat.apps) { a._st = stOf(a); a._date = (a.updatedAt || '') + (a.releasedAt || ''); }
const rankCmp = (x, y) => x._st - y._st || (x._st === 3 ? x.name.localeCompare(y.name) : y._date.localeCompare(x._date) || x.name.localeCompare(y.name));
const ranked = [...cat.apps].sort(rankCmp);
ranked.forEach((a, i) => { a._i = i; });
const shown = a => a._st < 2;            // live or in review: allowed on Today, New and updated, collections, featured
const byCat = new Map(), byTag = new Map();
for (const a of ranked) { for (const c of a.categories) { if (!byCat.has(c)) byCat.set(c, []); byCat.get(c).push(a); } for (const t of a.tags || []) { if (!byTag.has(t)) byTag.set(t, []); byTag.get(t).push(a); } }
const kindList = k => ranked.filter(a => kindOf(a) === k);
const STR = (k, d) => S[k] || d;
const STOPW = new Set(['of', 'the', 'and', 'for', 'to', 'in', 'a', 'an', '&']);
function mono(a) { const nm = a.name.split(':')[0].replace(/[^A-Za-z0-9& ]/g, ' ').split(/\s+/).filter(w => w && !STOPW.has(w.toLowerCase())); if (nm.length >= 2) return (nm[0][0] + nm[1][0]).toUpperCase(); const w = nm[0] || a.name; return (w[0] + (w[1] || '')).replace(/^./, c => c.toUpperCase()); }
const LEVELS = [['undergraduate', /undergrad|college|first[- ]year|sophomore/i], ['graduate', /\bgraduate\b|\bgrad\b|master|phd|doctoral/i], ['exam', /exam|gcse|a level|\bib\b|\bap\b|sat\b|gre\b|test prep|licen[cs]e|certif|\bpe\b|\bfe\b/i], ['k12', /k-12|grade \d|nursery|kindergarten|\bks\d\b|primary|elementary/i]];
const levelOf = a => { if (a.level) return a.level; const h = [a.name, a.subtitle, ...(a.tags || [])].join(' '); for (const [id, re] of LEVELS) if (re.test(h)) return id; return ''; };
const LV_NAMES = { undergraduate: 'Undergraduate', graduate: 'Graduate', exam: 'Exam prep', k12: 'K-12' };
const akaOf = a => (a.knownAs || []).filter(x => !a.name.toLowerCase().includes(x.toLowerCase()));
const V = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'site', 'style.css'))).update(fs.readFileSync(path.join(ROOT, 'site', 'site.js'))).update(fs.readFileSync(path.join(ROOT, 'site', 'design.css'))).update(fs.readFileSync(path.join(ROOT, 'site', 'design.js'))).digest('hex').slice(0, 8);
const emitted = new Set(); const sizes = new Map(); let written = 0, skipped = 0;
function out(rel, data) {
  const p = path.join(DIST, rel); emitted.add(rel);
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data); sizes.set(rel, buf.length);
  try { if (fs.readFileSync(p).equals(buf)) { skipped++; return; } } catch {}
  fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, buf); written++;
}
// ---- markdown (small, safe) ----
function inline(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" rel="noopener">$1</a>'); }
function md(src = '') {
  const lines = String(src).replace(/\r/g, '').split('\n'); let h = '', list = false, para = [];
  const flush = () => { if (para.length) { h += '<p>' + inline(para.join(' ')) + '</p>'; para = []; } };
  for (const l of lines) {
    const hm = l.match(/^#{1,4}\s+(.*)$/); if (hm) { flush(); if (list) { h += '</ul>'; list = false; } h += '<h3>' + inline(hm[1]) + '</h3>'; continue; }
    if (/^\s*[-*] /.test(l)) { flush(); if (!list) { h += '<ul>'; list = true; } h += '<li>' + inline(l.replace(/^\s*[-*] /, '')) + '</li>'; continue; }
    if (list) { h += '</ul>'; list = false; }
    if (!l.trim()) flush(); else para.push(l.trim());
  }
  flush(); if (list) h += '</ul>'; return h;
}
// ---- PNG generator (gradient) ----
function crc32(b) { let c, crc = ~0; for (let i = 0; i < b.length; i++) { c = (crc ^ b[i]) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return ~crc >>> 0; }
function chunk(t, d) { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); }
function png(w, h, fn) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; for (let x = 0; x < w; x++) { const [r, g, b] = fn(x / w, y / h); const o = y * (w * 4 + 1) + 1 + x * 4; raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = 255; } }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const grad = (u, v) => { const c = u * .5 + v * .5; const s = c < .55 ? mix([26, 17, 72], [38, 38, 143], c / .55) : mix([38, 38, 143], [28, 140, 190], (c - .55) / .45); const gl = Math.max(0, 1 - Math.hypot(u - .15, v - .1) * 2.2) * 70; return s.map(x => Math.min(255, Math.round(x + gl))); };
// ---- layout ----
const BRAND_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a45f2"/><stop offset=".55" stop-color="#3f62f5"/><stop offset="1" stop-color="#12c0c0"/></linearGradient></defs><rect width="40" height="40" rx="10" fill="url(#bg)"/><path d="M20 8l3.4 7 7.6 1-5.6 5.3 1.4 7.6L20 25.2 13.2 28.9l1.4-7.6L9 16l7.6-1z" fill="#fff" opacity=".95"/></svg>';
const exists = f => !!f && fs.existsSync(path.join(ROOT, f));
const IMG = (rel, o) => imageInfo(rel, (r, b) => out(r, b), o);
// responsive <img>: srcset (320..1440 webp), explicit width/height (no layout shift), blur-up placeholder
function img(rel, { alt = '', cls = '', sizes = '100vw', eager = false, widths, extra = '' } = {}) {
  const i = IMG(rel, widths ? { widths } : undefined);
  const bg = i.lqip ? ` style="background:url(${i.lqip}) center/cover"` : '';
  const ss = i.variants.length > 1 ? ` srcset="${srcset(i, '__R__')}" sizes="${sizes}"` : '';
  return `<img${cls ? ` class="${cls}"` : ''} src="__R__${esc(i.fallback)}"${ss} alt="${esc(alt)}"${i.w ? ` width="${i.w}" height="${i.h}"` : ''}${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${bg}${extra}>`;
}
const ICON_W = [96, 192, 384];
function iconUrl(a) { if (!exists(a.icon)) return ''; return IMG(a.icon, { widths: ICON_W, q: 85 }).fallback; }
function iconHtml(a, size = 64, eager) {
  const st = `style="--s:${size}px;--a:${esc(a.accent || '#5b4be8')}"`;
  if (exists(a.icon)) { const i = IMG(a.icon, { widths: ICON_W, q: 85 }); const ss = i.variants.length > 1 ? ` srcset="${srcset(i, '__R__')}" sizes="${size}px"` : ''; return `<img class="icon" ${st} src="__R__${esc(i.fallback)}"${ss} alt="" width="${size}" height="${size}"${eager ? '' : ' loading="lazy"'} decoding="async">`; }
  return D.gi(a, size, eager);
}
const D = createDesign({ esc, md, S, STR, catById, kindOf, isPh, avail: (() => { try { return new Set(fs.readdirSync(path.join(ROOT, 'site', 'm')).filter(e => e.endsWith('-hero.webp') && fs.existsSync(path.join(ROOT, 'site', 'm', e.replace('-hero', '-icon')))).map(e => e.replace('-hero.webp', ''))); } catch { return new Set(); } })() });
function tile(a) { return D.tile(a, iconHtml(a), (akaOf(a)[0] ? `<i class="aka">${esc(akaOf(a)[0])}</i> &middot; ` : '')); }
function tileOld(a) { const aka = akaOf(a)[0]; return `<a class="tile" href="__R__app/${a.slug}/">${iconHtml(a)}<span class="t"><b>${esc(a.name)}</b><small>${aka ? `<i class="aka">${esc(aka)}</i> &middot; ` : ''}${esc(a.subtitle)}</small></span>${a._st === 0 ? '' : `<span class="badge">${a._st === 1 ? S.inReview : S.comingSoon}</span>`}</a>`; }
function page({ depth, title, desc, path: pth, body, nav = '', json, og, noindex, head = '' }) {
  const R = depth ? '../'.repeat(depth) : './';
  const t = title === S.today ? cat.config.siteName : `${title} | ${cat.config.siteName}`;
  const canon = SITE + pth; const ogImg = og ? SITE + og : SITE + 'og-default.png';
  const navItems = [['today', '', S.today], ['games', 'games/', S.games], ['apps', 'apps/', S.apps], ['search', 'search/', S.search]]
    .map(([k, h, n]) => `<a href="${R}${h}"${nav === k ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  const ICO = { today: '<path d="M4 5h16v14H4zM4 9h16M8 13h5"/>', games: '<path d="M7 9h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5 2l-1-1H9l-1 1a3 3 0 0 1-5-2v-1a4 4 0 0 1 4-4zM8 11v4M6 13h4M16 12h.01M18 14h.01"/>', apps: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>' };
  const tabs = [['today', '', S.today], ['games', 'games/', S.games], ['apps', 'apps/', S.apps], ['search', 'search/', S.search]]
    .map(([k, h, n]) => `<a href="${R}${h}"${nav === k ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICO[k]}</svg><span>${n}</span></a>`).join('');
  const html = `<!doctype html><html lang="${cat.config.locale}" data-base="${R}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t)}</title><meta name="description" content="${esc(desc)}">${noindex ? '<meta name="robots" content="noindex">' : ''}<link rel="canonical" href="${canon}">${head.replace(/__R__/g, R)}<meta name="theme-color" content="#1a1148"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${canon}"><meta property="og:image" content="${ogImg}"><meta name="twitter:card" content="summary_large_image"><link rel="manifest" href="${R}manifest.webmanifest"><link rel="icon" href="${R}icon-192.png"><link rel="apple-touch-icon" href="${R}icon-192.png"><link rel="stylesheet" href="${R}style.css?v=__V__"><link rel="stylesheet" href="${R}design.css?v=__V__">${json ? `<script type="application/ld+json">${JSON.stringify(json).replace(/</g, '\\u003c')}</script>` : ''}<script>try{var t=localStorage.getItem('ei-theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}</script></head><body><a class="skip" href="#main">${S.skip}</a><header class="top"><div class="wrap bar"><a class="brand" href="${R}">${BRAND_SVG}<span><b>App Store</b><small>EqualInformation</small></span></a><nav class="main" aria-label="Primary">${navItems}</nav><form class="hsearch" action="${R}search/" method="get" role="search"><input type="search" name="q" placeholder="${esc(S.searchPlaceholder)}" aria-label="${esc(S.searchPlaceholder)}" autocomplete="off"></form><button class="iconbtn theme" id="theme" type="button" aria-label="${S.theme}">&#9680;</button></div></header><main id="main" class="wrap">${body}</main><footer class="foot"><div class="wrap cols"><span>&copy; EqualInformation. ${S.footerTag}</span><nav aria-label="Footer"><a href="${R}coming-soon/">${STR('comingSoonList', 'Coming soon')}</a><a href="${R}about/">${S.about}</a><a href="${R}developer/">${S.developer}</a><a href="https://equalinformation.com/" rel="noopener">equalinformation.com</a></nav></div></footer><nav class="tabbar" aria-label="Store tabs">${tabs}</nav><script>window.ASK_ENDPOINT=${JSON.stringify(cat.config.askEndpoint || '')};window.NO_RESULTS=${JSON.stringify(S.noResults)};window.WHY=${JSON.stringify(S.why)};window.TXT=${JSON.stringify({ live: STR('live', 'Live'), review: S.inReview, soon: S.comingSoon, allStatus: STR('allStatus', 'Any status'), allKinds: STR('allKinds', 'Games and apps'), allSubjects: STR('allSubjects', 'Any subject'), allLevels: STR('allLevels', 'Any level'), games: S.games, apps: S.apps, matches: STR('matches', 'matches'), match: STR('match', 'match'), page: STR('page', 'Page'), of: STR('of', 'of'), prev: STR('prev', 'Previous'), next: STR('next', 'Next'), go: STR('go', 'Go'), more: STR('moreMatches', 'Only the best 1000 matches are listed; add a word to narrow it down.'), lv: LV_NAMES })};window.SHARED=${JSON.stringify(S.shared)}</script><script src="${R}site.js?v=__V__" defer></script><script src="${R}design.js?v=__V__" defer></script></body></html>`;
  return html.replace(/__R__/g, R).replace(/__V__/g, V);
}
const storeBtns = a => ['ios', 'android'].map(p => {
  const s = a[p], name = p === 'ios' ? S.appStore : S.googlePlay, pre = p === 'ios' ? S.downloadOn : S.getItOn;
  if (s.status === 'live') return `<a class="store" href="${esc(s.url)}" rel="noopener" target="_blank"><span><small>${pre}</small>${name}</span></a>`;
  return `<span class="store soon" aria-label="${name}: ${s.status === 'review' ? S.inReview : S.comingSoon}"><span><small>${name}</small>${s.status === 'review' ? S.inReview : S.comingSoon}</span></span>`;
}).join('');
const sortNew = rankCmp;
const gradFor = a => `--g:linear-gradient(135deg,${a.accent || '#3b2bb8'},#1c5fb0)`;
function storyCard(s) {
  const first = bySlug[(s.appSlugs || [])[0]];
  return `<a class="story reveal" style="--g:linear-gradient(135deg,${esc(s.accent || '#26268f')},#1c5fb0)" href="${first ? `__R__app/${first.slug}/` : '__R__'}">${first && exists(first.hero) ? img(first.hero, { cls: 'sbg', sizes: '(min-width:700px) 380px, 100vw', widths: [320, 640, 960] }) : ''}<span class="kicker">${esc(s.kicker || '')}</span><h3>${esc(s.title)}</h3><p>${esc(s.subtitle || '')}</p></a>`;
}
const appGrid = list => `<div class="results">${list.map(tile).join('')}</div>`;
const row = list => `<div class="row">${list.map(tile).join('')}</div>`;
const sec = (title, inner, more) => `<div class="sec-head"><h2>${esc(title)}</h2>${more || ''}</div>${inner}`;

// ---- Today ----
{
  // Daily rotation: today.json "rotation" (slugs) or every app with a hero; index = day number since epoch (UTC at build, local day in the browser).
  const rotation = ((cat.today.rotation && cat.today.rotation.length ? cat.today.rotation : cat.apps.filter(x => exists(x.hero)).map(x => x.slug)).map(x => bySlug[x]).filter(x => x && shown(x)));
  const dayNo = Math.floor(Date.now() / 864e5);
  const feat = rotation.length ? rotation[dayNo % rotation.length] : (bySlug[cat.today.featured] || ranked[0]);
  const heroCard = (f, first) => {
    const heroImg = exists(f.hero) ? img(f.hero, { cls: 'bg', sizes: '(min-width:1180px) 1180px, 100vw', eager: first }) : '';
    return `<a class="hero-card reveal" style="${gradFor(f)}" href="__R__app/${f.slug}/">${heroImg}<span class="hero-in"><span><span class="kicker">${esc(f.editorial?.headline ? S.today : f.categories[0])}</span><h2>${esc(f.editorial?.headline || f.name)}</h2><p>${esc(f.shortDescription)}</p></span><span class="pill-app">${iconHtml(f, 52, 1)}<span><b>${esc(f.name)}</b><small>${esc(f.subtitle)}</small></span></span></span></a>`;
  };
  let body = '';
  if (feat) {
    body += D.banner(STR('todayTitle', 'Learn, play, explore'), STR('todaySub', 'Our own apps and games. Each page shows how the app is priced.'), 'today', { fams: ['planet', 'book', 'dice'], hue: 232 }) + `<p class="kicker">${S.featured}</p><div id="featured" data-day="${dayNo}" data-n="${rotation.length}">${heroCard(feat, true)}</div>`;
    if (rotation.length > 1) body += `<template id="rot">${rotation.map(f => heroCard(f, false)).join('')}</template>`;
  }
  const todayIso = new Date().toISOString().slice(0, 10);
  const stories = [...(cat.today.stories || [])].filter(x => x.date <= todayIso).sort((a, b) => b.date.localeCompare(a.date));
  if (stories.length) body += sec(S.today, `<div class="grid">${stories.map(storyCard).join('')}</div>`);
  for (const c of cat.collections.slice(0, 6)) body += sec(c.title, row(c.appSlugs.map(s => bySlug[s]).filter(x => x && shown(x))), `<a href="__R__collection/${c.id}/">${S.allApps}</a>`);
  body += sec(S.newAndUpdated, appGrid(ranked.filter(shown).slice(0, 24)), `<a href="__R__new/">${S.allApps}</a>`);
  { const nsoon = cat.apps.filter(x => x._st >= 2).length; if (nsoon) body += `<p class="soonlink"><a class="chip" href="__R__coming-soon/">${STR('comingSoonList', 'Coming soon')}: ${nsoon.toLocaleString('en-US')} ${STR('appsWord', 'apps')} &rsaquo;</a></p>`; }
  body += sec(S.categories, `<div class="grid">${cat.categories.filter(c => !c.group).map(c => `<a class="cat-card" style="--h:${c.hue || 250}" href="__R__category/${c.id}/"><b>${esc(c.name)}</b><p>${esc(c.blurb || '')}</p></a>`).join('')}</div>`);
  out('index.html', page({ depth: 0, title: S.today, desc: 'Discover games and apps from EqualInformation. Each app page shows how it is priced.', path: '', body, nav: 'today', og: 'og-default.png' }));
}
// ---- Games / Apps / categories / collections: paginated lists with search ----
const PAGE = 60;
const fmt = n => n.toLocaleString('en-US');
// windowed pager: Prev, 1, ..., cur-2..cur+2, ..., last, Next, "Page x of y", jump box (JS reveals it)
function pager(cur, total, url) {
  if (total < 2) return '';
  const set = new Set([1, total]); for (let k = cur - 2; k <= cur + 2; k++) if (k >= 1 && k <= total) set.add(k);
  const nums = [...set].sort((x, y) => x - y); let h = ''; let prev = 0;
  for (const n of nums) { if (prev && n - prev > 1) h += '<span class="gap" aria-hidden="true">&hellip;</span>'; h += n === cur ? `<a class="pg cur" aria-current="page" href="${url(n)}">${n}</a>` : `<a class="pg" href="${url(n)}" aria-label="${STR('page', 'Page')} ${n}">${n}</a>`; prev = n; }
  return `<nav class="pager" aria-label="Pages" data-tpl="${url('{n}')}" data-total="${total}">${cur > 1 ? `<a class="pg step" rel="prev" href="${url(cur - 1)}">&lsaquo; ${STR('prev', 'Previous')}</a>` : ''}${h}${cur < total ? `<a class="pg step" rel="next" href="${url(cur + 1)}">${STR('next', 'Next')} &rsaquo;</a>` : ''}<span class="pgof">${STR('page', 'Page')} ${cur} ${STR('of', 'of')} ${fmt(total)}</span><form class="jump" hidden><input type="number" min="1" max="${total}" inputmode="numeric" aria-label="${STR('page', 'Page')}" placeholder="#"><button type="submit">${STR('go', 'Go')}</button></form></nav>`;
}
// search + filters on a list; scope limits the search to this list (kind / category / slugs)
function lsearch(scope, { subject = false, kinds = false } = {}) {
  const sc = esc(JSON.stringify(scope));
  return `<form class="searchbox lsearch" role="search" data-scope="${sc}"><input type="search" autocomplete="off" placeholder="${esc(S.searchPlaceholder)}" aria-label="${esc(S.searchPlaceholder)}"><select data-f="st" aria-label="Status"><option value="">${STR('allStatus', 'Any status')}</option><option value="0">${STR('live', 'Live')}</option><option value="1">${S.inReview}</option><option value="2">${S.comingSoon}</option></select><select data-f="lv" aria-label="Level"><option value="">${STR('allLevels', 'Any level')}</option>${Object.entries(LV_NAMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></form>`;
}
// list page set. base: 'apps/all/'; first page lives at base, then base+'page/N/'
function listPages({ base, title, desc, sub = '', list, nav, scope, lead = '', chips = '', h1 }) {
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const u = n => `__R__${n === 1 ? base : `${base}page/${n}/`}`;
  for (let i = 0; i < pages; i++) {
    const n = i + 1, p = n === 1 ? base : `${base}page/${n}/`, depth = p.split('/').filter(Boolean).length;
    const head = `${n > 1 ? `<link rel="prev" href="${u(n - 1)}">` : ''}${n < pages ? `<link rel="next" href="${u(n + 1)}">` : ''}`;
    const body = `${D.banner(esc(h1 || title), sub ? esc(sub) : '', base, { hue: (cat.categories.find(c => base === `category/${c.id}/`) || {}).hue })}${n === 1 ? lead : ''}${chips}${lsearch(scope)}<p class="count" aria-live="polite">${fmt(list.length)} ${list.length === 1 ? STR('appWord', 'app') : STR('appsWord', 'apps')}</p><div id="lbase">${pager(n, pages, u)}${appGrid(list.slice(i * PAGE, (i + 1) * PAGE))}${pager(n, pages, u)}</div><div id="lsres" hidden><div class="pgslot pgtop"></div><div class="results"></div><div class="pgslot"></div></div>`;
    out(p + 'index.html', page({ depth, title: n > 1 ? `${title}: ${STR('page', 'Page')} ${n}` : title, desc, path: p, nav, body, head }));
  }
}
const catChips = list => `<div class="cats">${list.map(c => `<a class="chip" href="__R__category/${c.id}/">${esc(c.name)}</a>`).join('')}</div>`;
const softLinks = (...l) => `<div class="cats">${l.map(([h, t]) => `<a class="chip alt" href="__R__${h}">${t}</a>`).join('')}</div>`;
function listing(kind, label, pth) {
  const all = kindList(kind), shownList = all.filter(shown), nsoon = all.length - shownList.length;
  const cats = cat.categories.filter(c => c.kind === kind), subj = cats.filter(c => c.group === 'subject'), main = cats.filter(c => !c.group);
  const rows = cats.map(c => ({ c, l: (byCat.get(c.id) || []).filter(a => kindOf(a) === kind && shown(a)) })).filter(x => x.l.length).sort((x, y) => y.l.length - x.l.length).slice(0, 10);
  const body = `${D.banner(label, `${fmt(all.length)} ${kind === 'game' ? S.games.toLowerCase() : S.apps.toLowerCase()} &middot; ${fmt(shownList.length)} ${STR('available', 'available or in review')}${nsoon ? ` &middot; ${fmt(nsoon)} ${S.comingSoon.toLowerCase()}` : ''}`, pth, { fams: kind === 'game' ? ['dice', 'chess', 'puzzle'] : ['book', 'atom', 'bulb'] })}${lsearch({ kind })}<div id="lbase">${softLinks([`${pth}all/`, `${STR('browseAll', 'Browse all')} (${fmt(all.length)})`], ['coming-soon/' + (kind === 'game' ? 'games/' : 'apps/'), `${S.comingSoon} (${fmt(nsoon)})`])}${main.length ? catChips(main) : ''}${subj.length ? `<div class="sec-head"><h2>${STR('subjects', 'Subjects')}</h2></div>${catChips(subj)}` : ''}` + sec(S.newAndUpdated, appGrid(shownList.slice(0, 24))) + rows.map(({ c, l }) => sec(c.name, row(l.slice(0, 14)), `<a href="__R__category/${c.id}/">${S.allApps}</a>`)).join('') + `</div><div id="lsres" hidden><div class="results"></div><div class="pgslot"></div></div>`;
  out(pth + 'index.html', page({ depth: 1, title: label, desc: `${label} from EqualInformation.`, path: pth, body, nav: kind === 'game' ? 'games' : 'apps' }));
  listPages({ base: pth + 'all/', title: `${STR('all', 'All')} ${label.toLowerCase()}`, desc: `Every ${label.toLowerCase()} entry from EqualInformation, live first.`, list: all, nav: kind === 'game' ? 'games' : 'apps', scope: { kind }, chips: kind === 'app' && main.length ? catChips(main.concat(subj)) : catChips(cats) });
}
listing('game', S.games, 'games/'); listing('app', S.apps, 'apps/');
for (const c of cat.categories) listPages({ base: `category/${c.id}/`, title: c.name, desc: `${c.name} apps and games from EqualInformation.`, sub: c.blurb || '', list: byCat.get(c.id) || [], nav: c.kind === 'game' ? 'games' : 'apps', scope: { cat: c.id } });
for (const c of cat.collections) { const l = c.appSlugs.map(s => bySlug[s]).filter(x => x && shown(x)); listPages({ base: `collection/${c.id}/`, title: c.title, desc: c.subtitle || c.title, sub: c.subtitle || '', list: l, nav: '', scope: { slugs: l.map(x => x.slug) } }); }
listPages({ base: 'new/', title: S.newAndUpdated, desc: 'New and updated apps and games from EqualInformation.', list: ranked.filter(shown), nav: 'today', scope: { max: 1 } });
{ const soon = ranked.filter(a => a._st >= 2);
  const sc = softLinks(['coming-soon/', STR('all', 'All')], ['coming-soon/games/', S.games], ['coming-soon/apps/', S.apps]);
  listPages({ base: 'coming-soon/', title: STR('comingSoonList', 'Coming soon'), desc: 'Apps and games on the way from EqualInformation.', sub: STR('soonSub', 'Not on the stores yet. Each page tells you what the app is for.'), list: soon, nav: '', scope: { max: 2, min: 2 }, chips: sc });
  listPages({ base: 'coming-soon/games/', title: `${STR('comingSoonList', 'Coming soon')}: ${S.games}`, desc: 'Games on the way from EqualInformation.', list: soon.filter(a => kindOf(a) === 'game'), nav: 'games', scope: { kind: 'game', min: 2 }, chips: sc });
  listPages({ base: 'coming-soon/apps/', title: `${STR('comingSoonList', 'Coming soon')}: ${S.apps}`, desc: 'Apps on the way from EqualInformation.', list: soon.filter(a => kindOf(a) === 'app'), nav: 'apps', scope: { kind: 'app', min: 2 }, chips: sc }); }
// ---- per-app Open Graph images (1200x630 jpg), built from hero + icon + name; cached in .cache/ ----
const shownTop = ranked.filter(shown).slice(0, 40);
const OGS = await ogImages(cat.apps.filter(a => !isPh(a)).map(a => ({ key: a.slug, name: a.name, subtitle: a.subtitle, accent: a.accent, heroAbs: exists(a.hero) ? path.join(ROOT, a.hero) : '', iconAbs: exists(a.icon) ? path.join(ROOT, a.icon) : '', siteName: cat.config.siteName })));
function appOg(a) { const jpg = OGS.get(a.slug); if (!jpg) return undefined; const rel = `og/${a.slug}.jpg`; out(rel, jpg); return rel; }
// ---- app pages ----
for (const a of cat.apps) {
  const c0 = catById[a.categories[0]];
  const shots = a.screenshots || [];
  const shotsHtml = ['phone', 'tablet'].map(dv => { const l = shots.filter(s => s.device === dv); return l.length ? `<div class="shots ${dv}" tabindex="0" role="region" aria-label="${S.screenshots} (${dv})">${l.map(s => `<figure>${img(s.src, { alt: s.caption || a.name, widths: [320, 640, 960], sizes: dv === 'tablet' ? '(min-width:700px) 420px, 70vw' : '(min-width:700px) 260px, 60vw' })}${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''; }).join('');
  const hero = exists(a.hero) ? img(a.hero, { cls: 'hero-img', alt: a.name, sizes: '(min-width:1180px) 1180px, 100vw', eager: false }) : '';
  const rel = (a.related || []).map(s => bySlug[s]).filter(Boolean);
  // You might also like: curated first, then best category/tag overlap among the top-ranked members of each list (live apps rank first; no O(n^2)).
  const sc = new Map(); const bump = (list, w, cap) => { for (let k = 0; k < Math.min(cap, list.length); k++) { const x = list[k]; if (x !== a) sc.set(x, (sc.get(x) || 0) + w); } };
  for (const c of a.categories) bump(byCat.get(c) || [], 2, 80); for (const t of a.tags || []) bump(byTag.get(t) || [], 1, 40);
  const cand = [...sc.entries()].filter(([x]) => !rel.includes(x)).sort((x, y) => y[1] - x[1] || x[0]._i - y[0]._i).map(e => e[0]);
  let like;
  if (isPh(a)) { // placeholders: a few live apps plus their neighbours in the same list, so related links spread across the catalogue
    const own = byCat.get(a.categories[0]) || [], at = own.indexOf(a), nb = []; for (let k = 1; nb.length < 4 && k < 40; k++) for (const j of [at + k, at - k]) if (own[j] && own[j] !== a && !nb.includes(own[j]) && nb.length < 4) nb.push(own[j]);
    like = [...rel, ...cand.filter(shown).slice(0, 4), ...nb].filter((x, k, arr) => arr.indexOf(x) === k).slice(0, 8);
  } else like = [...rel, ...cand].slice(0, 6);
  const more = isPh(a) ? [] : shownTop.filter(x => x !== a && !like.includes(x)).slice(0, 8);
  
  const notify = a.ios.status !== 'live' || a.android.status !== 'live' ? `<a class="notify" href="mailto:${esc(cat.config.notifyEmail || 'support@equalinformation.com')}?subject=${encodeURIComponent('Notify me: ' + a.name)}&body=${encodeURIComponent('Please email me when ' + a.name + ' is available on ' + (a.ios.status !== 'live' && a.android.status !== 'live' ? 'iOS and Android' : a.ios.status !== 'live' ? 'iOS' : 'Android') + '.')}">${S.notify}</a>` : '';
  const share = `<button type="button" class="share" data-title="${esc(a.name)}" data-text="${esc(a.subtitle)}" data-url="${SITE}app/${a.slug}/">${S.share}</button>`;
  const info = [[S.seller, a.developer], [S.price, a.price], [S.category, a.categories.map(x => (catById[x] || {}).name).filter(Boolean).join(', ')], [S.age, a.ageRating], [S.released, a.releasedAt], [S.updated, a.updatedAt], a.version ? [S.version, a.version] : null].filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  const akaline = (a.knownAs || []).length ? `<p class="akaline">${kindOf(a) === 'game' ? STR('classicGame', 'Classic game') : STR('alsoKnownAs', 'Also known as')}: ${(a.knownAs).map(esc).join(', ')}</p>` : '';
  const body = D.detail(a, { iconHtml, shotsHtml, heroImg: hero, like, more, notify, share, info, storeBtns, row, sec, shots, akaline });
  const ld = { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: a.name, description: a.shortDescription, applicationCategory: c0 && c0.kind === 'game' ? 'GameApplication' : 'UtilitiesApplication', operatingSystem: [a.ios.status === 'live' ? 'iOS' : null, a.android.status === 'live' ? 'Android' : null].filter(Boolean).join(', ') || 'iOS, Android', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: { '@type': 'Organization', name: a.developer, url: cat.config.developerUrl }, datePublished: a.releasedAt, dateModified: a.updatedAt, image: a.icon ? SITE + a.icon : undefined, contentRating: a.ageRating, url: SITE + `app/${a.slug}/` };
  out(`app/${a.slug}/index.html`, page({ depth: 2, title: `${a.name}: ${a.subtitle}`, desc: a.shortDescription, path: `app/${a.slug}/`, body, nav: kindOf(a) === 'game' ? 'games' : 'apps', json: ld, og: appOg(a) }));
}
// ---- search (sharded index, best-ranked apps first so the first shard already answers most searches) ----
{
  const SHARD = 500;
  const recs = ranked.map(a => { const r = { s: a.slug, n: a.name, t: a.subtitle, k: kindOf(a), c: a.categories.map(x => (catById[x] || {}).name || x), ci: a.categories, g: a.tags || [], d: a.shortDescription.length > 110 ? a.shortDescription.slice(0, 107) + '...' : a.shortDescription, i: iconUrl(a), a: a.accent || '', st: a._st === 3 ? 2 : a._st }; if (!r.i) { r.m = mono(a); r.f = D.famOf(a); r.k2 = D.lookOf(a).k; r.a = D.lookOf(a).a; r.d = D.lookOf(a).d; r.o = D.lookOf(a).o; r.h = D.lookOf(a).h; } const sj_ = D.subjOf(a); if (sj_) r.sj = sj_;  if (a.knownAs?.length) r.ka = a.knownAs; if (a.aliases?.length) r.al = a.aliases; const lv = levelOf(a); if (lv) r.lv = lv; if (isPh(a)) r.p = 1; return r; });
  const n = Math.max(1, Math.ceil(recs.length / SHARD));
  for (let i = 0; i < n; i++) out(`search-index-${i}.json`, JSON.stringify(recs.slice(i * SHARD, (i + 1) * SHARD)));
  out('search-index.json', JSON.stringify({ shards: n, count: recs.length, synonyms: cat.synonyms }));
  const sugg = ['calculus', 'chess', 'a calm puzzle for the plane', 'thermodynamics', 'for kids'];
  const subjOpts = cat.categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  const body = `${D.banner(S.search, 'Type to search instantly, or press Ask to describe what you want in your own words. Standard names and field keywords work: try "chess", "calculus" or "thermodynamics".', 'search', { fams: ['globe', 'chart', 'bulb'] })}<form id="sform" class="searchbox lsearch" role="search" data-scope="{}"><input id="q" type="search" autocomplete="off" placeholder="${esc(S.askPlaceholder)}" aria-label="${S.searchPlaceholder}"><button type="submit">${S.ask}</button><div class="filters"><select data-f="k" aria-label="Kind"><option value="">${STR('allKinds', 'Games and apps')}</option><option value="game">${S.games}</option><option value="app">${S.apps}</option></select><select data-f="st" aria-label="Status"><option value="">${STR('allStatus', 'Any status')}</option><option value="0">${STR('live', 'Live')}</option><option value="1">${S.inReview}</option><option value="2">${S.comingSoon}</option></select><select data-f="ci" aria-label="Subject"><option value="">${STR('allSubjects', 'Any subject')}</option>${subjOpts}</select><select data-f="lv" aria-label="Level"><option value="">${STR('allLevels', 'Any level')}</option>${Object.entries(LV_NAMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div></form><div class="sugg">${sugg.map(s => `<button type="button">${esc(s)}</button>`).join('')}</div><div id="answer" class="answer" hidden aria-live="polite"></div><p class="count" id="scount" aria-live="polite"></p><div class="pgslot pgtop" id="spgtop"></div><div id="results" class="results" aria-live="polite"></div><div class="pgslot" id="spg"></div><noscript><p>Search needs JavaScript. Browse <a href="__R__apps/">Apps</a> or <a href="__R__games/">Games</a>.</p></noscript>`;
  out('search/index.html', page({ depth: 1, title: S.search, desc: 'Search and ask the EqualInformation App Store.', path: 'search/', body, nav: 'search' }));
}
// ---- static pages ----
listPages({ base: 'developer/', title: S.developer, h1: 'EqualInformation', desc: 'Apps by EqualInformation.', sub: 'We make useful, friendly apps and games. Everything here is ours.', list: ranked, nav: '', scope: {} });
out('about/index.html', page({ depth: 1, title: S.about, desc: 'About the EqualInformation App Store.', path: 'about/', nav: '', body: `<h1>${S.about}</h1><div class="prose"><p>This is the EqualInformation App Store: a home for the apps and games we build ourselves. Each app page shows how it is priced.</p><p>Store buttons appear only when an app is live on the App Store or Google Play. Until then you will see "Coming soon", never a dead link.</p><p>Search understands plain language: try "a calm puzzle for the plane" or "games like Sample Pebbles".</p></div>` }));
out('404.html', page({ depth: 0, title: 'Not found', desc: 'Page not found.', path: '404.html', noindex: true, body: `<h1>Page not found</h1><p class="lede">That page moved or never existed. <a href="__R__">Back to Today</a> or <a href="__R__search/">search</a>.</p>` }).replace('href="./style.css', 'href="/app-store/style.css').replace('src="./site.js', 'src="/app-store/site.js'));
out('offline.html', page({ depth: 0, title: 'Offline', desc: S.offline, path: 'offline.html', noindex: true, body: `<h1>${S.offline}</h1>` }));
// ---- seo / pwa ----
const urls = [...emitted].filter(f => f.endsWith('index.html') && !/^(offline|404)/.test(f)).map(f => f.replace(/index\.html$/, ''));
const SM = 40000, smN = Math.ceil(urls.length / SM);
const smXml = l => `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${l.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('')}</urlset>`;
if (smN <= 1) out('sitemap.xml', smXml(urls));
else { for (let i = 0; i < smN; i++) out(`sitemap-${i + 1}.xml`, smXml(urls.slice(i * SM, (i + 1) * SM))); out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Array.from({ length: smN }, (_, i) => `<sitemap><loc>${SITE}sitemap-${i + 1}.xml</loc></sitemap>`).join('')}</sitemapindex>`); }
out('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
out('manifest.webmanifest', JSON.stringify({ name: cat.config.siteName, short_name: cat.config.shortName, start_url: './', scope: './', display: 'standalone', background_color: '#090b1c', theme_color: '#1a1148', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }));
out('icon-192.png', png(192, 192, grad)); out('icon-512.png', png(512, 512, grad)); out('og-default.png', png(1200, 630, grad));
for (const f of ['style.css', 'site.js', 'design.css', 'design.js']) out(f, fs.readFileSync(path.join(ROOT, 'site', f)));
// shared 3D motif library (site/m) and generator helpers
{ const md_ = path.join(ROOT, 'site', 'm'); if (fs.existsSync(md_)) for (const e of fs.readdirSync(md_)) if (/\.webp$/.test(e)) out('m/' + e, fs.readFileSync(path.join(md_, e))); }
// assets (copy referenced app assets only)
function copyDir(src, rel) { if (!fs.existsSync(src)) return; for (const e of fs.readdirSync(src, { withFileTypes: true })) { const s = path.join(src, e.name), r = rel + '/' + e.name; if (e.isDirectory()) copyDir(s, r); else if (!e.name.startsWith('.') && !(HAVE_CWEBP && /\.webp$/i.test(e.name))) out(r, fs.readFileSync(s)); } }
copyDir(path.join(ROOT, 'assets'), 'assets');
// version + service worker
const htmlSig = crypto.createHash('sha1'); for (const f of [...emitted].sort()) { if (f.endsWith('.html') || f.endsWith('.css') || f.endsWith('.js') || f.endsWith('.json')) htmlSig.update(f + sizes.get(f)); }
const swSrc = `const V='ei-${V}-${htmlSig.digest('hex').slice(0, 8)}';
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(['./','offline.html','style.css','site.js'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r);const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>null);
if(hit)return hit;const res=await net;if(res)return res;if(r.mode==='navigate')return c.match('offline.html');return Response.error()}))});`;
out('sw.js', swSrc);
// prune stale files from dist
(function prune(dir, rel) { if (!fs.existsSync(dir)) return; for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const r = rel ? rel + '/' + e.name : e.name; if (e.isDirectory()) { prune(path.join(dir, e.name), r); try { fs.rmdirSync(path.join(dir, e.name)); } catch {} } else if (!emitted.has(r)) fs.unlinkSync(path.join(dir, e.name)); } })(DIST, '');
console.log(`built ${cat.apps.length} apps${cat.sample ? ' (sample)' : ''}: ${emitted.size} files, ${written} written, ${skipped} unchanged -> dist/`);
