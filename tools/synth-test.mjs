// Scale test (never commit its output): node tools/synth-test.mjs <repo-abs-path> <tempdir-abs-path> 7300, then in <tempdir>: node tools/validate-catalog.mjs && node tools/build.mjs
import fs from 'node:fs'; import path from 'node:path';
const [repo, out, countS] = process.argv.slice(2); const N = +countS;
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
for (const e of ['catalog', 'site', 'tools', 'docs', 'site.config.json']) fs.cpSync(path.join(repo, e), path.join(out, e), { recursive: true });
for (const e of ['assets', '.cache']) { try { fs.symlinkSync(path.join(repo, e), path.join(out, e)); } catch {} }
const cats = JSON.parse(fs.readFileSync(path.join(out, 'catalog/categories.json'))).filter(c => c.group === 'subject');
const topics = ['Calculus', 'Linear Algebra', 'Thermodynamics', 'Circuits', 'Macroeconomics', 'Genetics', 'Organic Chemistry', 'Statics', 'Algorithms', 'Optics', 'Probability', 'Fluid Mechanics', 'Cognition', 'Ecology', 'Accounting', 'Signals', 'Materials', 'Astronomy', 'Neuroscience', 'Contracts'];
const brands = "Quillora Brisklet Zindle Orriqua Fernalyn Lumorra Sleuthwyn Stamino Kinevo Exvia".split(" ");
const lv = ['Undergraduate', 'Graduate', 'Grade 9', 'Exam Prep', 'Professional'];
fs.mkdirSync(path.join(out, 'catalog/apps'), { recursive: true });
for (let i = 0; i < N; i++) {
  const t = topics[i % topics.length], b = brands[(i * 7) % brands.length] + (i >> 5).toString(36), c = cats[(i * 3) % cats.length], l = lv[i % lv.length];
  const slug = `syn-${t.toLowerCase().replace(/[^a-z]+/g, '-')}-${i}`;
  const o = { slug, name: `${t} ${l}: ${b}`, subtitle: `${t} for ${l}`.slice(0, 30), categories: [c.id], tags: [t.toLowerCase(), 'practice', 'quizzes', 'adaptive', 'lessons', 'explanations', c.id, l.toLowerCase(), 'study', 'problems'], aliases: [t.toLowerCase() + ' course'], developer: 'EqualInformation',
    shortDescription: `Learn ${t} step by step with adaptive quizzes (${i}).`, longDescription: `${t} at ${l} level, number ${i}.\n\nWork through problems in a Classical view or a Real-World view, with explanations after every answer. ${'Detail '.repeat(40)}${i}`,
    price: 'Free', monetization: 'Free with an optional monthly Plus subscription', ageRating: '4+', releasedAt: '2026-12-26', updatedAt: '2026-12-26', placeholder: true, accent: '#' + ((i * 2654435) % 0xffffff).toString(16).padStart(6, '0'),
    ios: { status: 'soon', bundleId: 'com.synthetic.app' + i, appleId: String(6000000000 + i) }, android: { status: 'soon', package: 'com.synthetic.app' + i }, privacyUrl: 'https://equalinformation.com/privacy.html' };
  fs.writeFileSync(path.join(out, 'catalog/apps', slug + '.json'), JSON.stringify(o, null, 2));
}
console.log('synthetic', N, '->', out);
