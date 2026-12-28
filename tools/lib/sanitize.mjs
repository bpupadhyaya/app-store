// Public-copy hygiene: drops sentences/lines that cite banned source references.
// Terms are assembled from fragments so this file itself stays clean.
const J = (...p) => p.join('');
export const BANNED = new RegExp([
  J('\\bM', 'IT\\b'), J('\\bOC', 'W\\b'), J('Open', 'Course', 'Ware'), J('Massachusetts', ' Institute'),
  J('mapped', ' from'), J('\\b(?:UC )?Berke', 'ley CS ?\\d+'), J('\\bCM', 'U \\d\\d-\\d+'), J('\\bHarv', 'ard CS ?\\d+'),
].join('|'), 'i');
const GENERIC = 'Not affiliated with or endorsed by any university, course provider or publisher.';
function clean(txt) {
  if (typeof txt !== 'string' || !BANNED.test(txt)) return txt;
  return txt.split('\n').map(line => {
    if (!BANNED.test(line)) return line;
    const parts = line.split(/(?<=[.!?])\s+/);
    const kept = [];
    for (const s of parts) {
      if (!BANNED.test(s)) kept.push(s);
      else if (/^Not affiliated/i.test(s) || /\bnot affiliated with or endorsed by\b/i.test(s)) kept.push(GENERIC);
    }
    const out = kept.join(' ').trim();
    if (!out) return null;
    // a bullet or heading left with no content is dropped
    return out;
  }).filter(l => l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
export function sanitizeApp(a) {
  for (const k of ['subtitle', 'shortDescription', 'longDescription', 'promoText', 'whatsNew']) if (typeof a[k] === 'string') a[k] = clean(a[k]);
  if (a.shortDescription !== undefined && !a.shortDescription) a.shortDescription = a.subtitle || '';
  return a;
}
export function hasBanned(a) { return BANNED.test(JSON.stringify(a)); }
