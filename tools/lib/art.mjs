// Subject -> 3D motif mapping and per-app deterministic look. The 3D motifs are a SHARED, pre-rendered library
// (site/m/<family>-s|icon|hero.webp, rendered by tools/art3d/motifs.py); per-app uniqueness comes from the accent-driven
// CSS backdrop, a seeded hue shift of the object and a seeded layout of floating shapes. No per-app image files.
// Isomorphic (build + browser): no node imports.
export function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function hueOf(hex) { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 232; const n = parseInt(m[1], 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 232; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return Math.round((h * 60 + 360) % 360); }
// bright academic palette: no gold/yellow/olive, no murky dark. Returns an accent string safe for the CSS gradients.
export function safeAccent(hex) { const h = hueOf(hex); if (h > 28 && h < 78) { const nh = h < 52 ? 12 : 128; return `hsl(${nh} 80% 50%)`; } return /^#[0-9a-f]{6}$/i.test(hex || '') ? hex : '#4a5ef0'; }
const FW = [
  ['chess', /\b(chess|checkers|draughts|board game|backgammon|go stone|baduk|othello|reversi|mancala)/], ['dice', /\b(dice|yahtzee|ludo|farkle|snakes)/], ['cards', /\b(cards?\b|solitaire|poker|rummy|blackjack|spades)/], ['puzzle', /\b(puzzle|sudoku|jigsaw|match|slide|nonogram|maze)/], ['tiles', /\b(word|crossword|anagram|scrabble|spelling|letters)/], ['ball', /\b(soccer|football|basketball|cricket|tennis|golf|baseball|sport|athlet)/], ['pad', /\b(arcade|casual|runner|shooter|platform|game)/],
  ['atom', /\b(atom|quantum|nuclear|particle|electrons?\b|subatomic|relativity|modern physics)/], ['dna', /\b(dna|genetic|genom|heredit|evolution|biotech|molecular biology)/], ['cell', /\b(cell|physiolog|microbio|histolog|immun|pathology|biology)/], ['flask', /\b(laborator|experiment|titration|reaction|pharma|chemical engineering|stoichiom)/], ['molecule', /\b(chemi|molecul|organic|polymer|biochem|bond|materials)/],
  ['control', /\b(control|feedback|automation|mechatron|robot)/], ['circuit', /\b(circuit|electronic|electrical|semiconductor|analog|embedded|power systems|signals)/], ['chip', /\b(processor|computer architecture|hardware|microcontroller|vlsi|operating system)/], ['code', /\b(programming|software|coding|computer science|computing|python|java|algorithm|web develop|compiler)/], ['network', /\b(network|graph theory|internet|distributed|database|information systems|machine learning|artificial intell|data science)/],
  ['drops', /\b(fluid|hydraulic|water|aerodynamic|hydrology|ocean|weather|atmospher|meteorolog|rain|marine)/], ['thermo', /\b(thermo|heat|combustion|refrigerat|thermal|energy)/], ['magnet', /\b(electromagnet|magnet|maxwell|electrostatic|electrodynamic)/], ['wave', /\b(wave|optics|acoustic|fourier|oscillat|vibration|sound|photon|signals?)/], ['pendulum', /\b(mechanic|motion|kinematic|newton|dynamics|statics|force|physics)/], ['gear', /\b(machine|gear|manufactur|mechanism|machining|industrial|engineering)/],
  ['rocket', /\b(aerospace|aeronaut|propulsion|flight|rocket|aircraft|orbital mech)/], ['planet', /\b(astronom|space|cosmo|planet|astrophys|stellar|galax|solar system)/], ['mountain', /\b(geolog|earth science|geomorph|terrain|mineral|tectonic|geotech|seismic)/], ['book', /\b(history|histories|civilizations|empires)/], ['bridge', /\b(bridge|truss|civil engineering|civil\b|structural|construction|infrastructure)/], ['building', /\b(architect|urban|government|politic|civics|ancient|medieval)/], ['map', /\b(map|navigation|gis\b|surveying|cartograph|transport|geograph)/], ['globe', /\b(world|global|international|climate|culture|geopolit|earth)/],
  ['leaf', /\b(ecolog|environment|botany|plant|agricult|forest|sustainab|nature|horticult|conservation)/], ['tree', /\b(taxonom|phylogen|decision|data structure|ecosystem|tree)/], ['heart', /\b(health|nutrition|nursing|fitness|wellness|cardio|clinical|medic|patient|first aid|anatomy)/],
  ['scales', /\b(law|legal|ethic|justice|constitution|contract|jurisprud)/], ['shield', /\b(security|cyber|safety|risk|defense|insurance|privacy)/], ['coins', /\b(financ|account|invest|bank|money|budget|business|tax|audit|econom|market|trade|payroll)/], ['pie', /\b(statistic|probabil|distribution|sampling|survey|demograph)/], ['chart', /\b(data|analytics|econometric|regression|forecast|operations research|quantitative)/],
  ['matrix', /\b(linear algebra|matrix|matrices|vector|tensor|numerical)/], ['geometry', /\b(geometr|trigonometr|angle|triangle|topolog|euclid)/], ['math', /\b(calculus|algebra|equation|function|differential|mathemat|math|analysis|number theory|discrete)/], ['calc', /\b(calculator|arithmetic|numeracy|number|counting)/],
  ['speech', /\b(language|linguist|spanish|french|german|vocabular|communicat|speaking|conversation|translation|rhetoric)/], ['book', /\b(literature|writing|english|reading|essay|history|humanit|philosoph|poetry|grammar|novel|religion|classics)/], ['brain', /\b(psycholog|cogniti|neuro|memory|thinking|behavio|mind|learning science)/], ['music', /\b(music|rhythm|melody|piano|audio|song|guitar)/], ['palette', /\b(art\b|design|drawing|painting|visual|graphic|photograph|color|colour|film|theatre|theater)/],
  ['people', /\b(sociolog|anthropolog|social|communit|teaching|pedagog|management|leadership|human resources|organization|marketing)/], ['clock', /\b(timing|schedul|project management|project|planning|productiv|clock|time management)/], ['bulb', /\b(innovation|entrepreneur|creativ|idea|study skills|skills)/],
];
const FALL = ['network', 'geometry', 'wave', 'bulb', 'math', 'gear', 'book', 'globe'];
export const FAMILIES = [...new Set([...FW.map(x => x[0]), ...FALL])];
// Score every family by keyword hits, weighted by where they occur (name and subtitle count most, then subject category, then tags); ties go to the earlier, more specific family.
export function familyOf(name = '', subtitle = '', tags = [], cats = []) {
  const norm = t => String(t || '').toLowerCase().replace(/[-_]/g, ' ');
  const fields = [[norm(name), 6], [norm(subtitle), 4], [norm((cats || []).join(' . ')), 3], [norm((tags || []).join(' . ')), 2]];
  let best = '', top = 0;
  for (const [k, re0] of FW) {
    let sc = 0; const re = new RegExp(re0.source, 'g');
    for (const [txt, w] of fields) { const m = txt.match(re); if (m) sc += w * Math.min(m.length, 2); }
    if (sc > top) { top = sc; best = k; }
  }
  return best || FALL[hash(name) % FALL.length];
}
function hsl2rgb(h, s, l) { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), g = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [g(0), g(8), g(4)].map(x => Math.round(x * 255)); }
const lumOf = rgb => { const c = rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
// a saturated, bright-looking but text-safe (white text >= 5:1) version of an accent, for backgrounds that carry text
export function deepOf(hex) { const h = hueOf(safeAccent(hex).startsWith('#') ? hex : '#e8503a'); const hh = safeAccent(hex).startsWith('hsl') ? (/\((\d+)/.exec(safeAccent(hex))[1] | 0) : h; let l = 46, rgb = hsl2rgb(hh, 78, l); while (1.05 / (lumOf(rgb) + .05) < 5 && l > 14) { l -= 2; rgb = hsl2rgb(hh, 78, l); } return '#' + rgb.map(x => x.toString(16).padStart(2, '0')).join(''); }
// per-app look: seeded hue shift for the 3D object (kept out of the gold range), seeded orb layout
export function look(slug, accent) { const h = hash(slug), k = -58 + (h % 84); const a = safeAccent(accent), hh = a.startsWith('hsl') ? +/\((\d+)/.exec(a)[1] : hueOf(a); const o = (hh < 70 || hh > 300) ? -1 : 1; return { k, a, d: deepOf(accent), o, h: hh, seed: h }; }

export function hueAccent(h) { const [r, g, b] = hsl2rgb(h, 78, 48); return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join(''); }

const ng = h => { h = ((Math.round(h) % 360) + 360) % 360; return h > 28 && h < 80 ? (h < 54 ? 14 : 112) : h; };
// four harmonious hues around a base hue, never in the gold range
export function hues(h, o) { return [ng(h), ng(h + o * 38), ng(h - o * 50), ng(h + o * 62)]; }
export function hueVars(l) { const [a, b, c, d] = hues(l.h, l.o); return `--h1:${a};--h2:${b};--h3:${c};--h4:${d}`; }
