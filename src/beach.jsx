// The beach world's shared sign set: cartoon beach characters in one fixed palette, each with a thick ink outline.
// Every sign is drawn on a 100×100 box; colours come from the world's CSS variables (--b-*), the outline from
// --b-outline and its width from --sw (big signs set a thinner --sw so the outline stays the same weight on screen).
// A secret senior signs their junior's card with one sign (PairSign) until reveal day.
import { useEffect, useId, useRef } from 'react';
import { useWorld, isAdminView } from './world.js';

const C = { cobalt: 'var(--b-cobalt)', coral: 'var(--b-coral)', sun: 'var(--b-sun)', ink: 'var(--b-ink)', plate: 'var(--b-plate)', sand: 'var(--b-sand)', cheek: 'var(--b-cheek)', out: 'var(--b-outline)', water: 'var(--b-shallow)', lens: 'var(--b-lens)',
  leaf: 'var(--b-leaf)', leaf2: 'var(--b-leaf-2)', wood: 'var(--b-wood)', jelly: 'var(--b-jelly)', print: 'var(--b-print)', wet: 'var(--b-wet)', wdark: 'var(--w-dark)', wlight: 'var(--w-light)' };
const col = c => C[c] || c;
// an outlined shape: the fill, then the cartoon line around it
const o = (c, w) => ({ fill: col(c), stroke: C.out, strokeWidth: w || 'var(--sw, 4.5)', strokeLinejoin: 'round', strokeLinecap: 'round' });
const line = w => ({ fill: 'none', stroke: C.out, strokeWidth: w || 'var(--sw, 4.5)', strokeLinejoin: 'round', strokeLinecap: 'round' });

// a face: two shiny eyes, a smile and round cheeks (s scales it, gap is the distance between the eyes)
function Face({ x = 50, y = 50, s = 1, gap = 9, cheeks = true, sleepy = false }) {
  const e = 3.6 * s, g = gap * s;
  return (
    <g>
      {cheeks && <><ellipse cx={x - g - 5 * s} cy={y + 7 * s} rx={4.6 * s} ry={3 * s} style={{ fill: C.cheek }} />
        <ellipse cx={x + g + 5 * s} cy={y + 7 * s} rx={4.6 * s} ry={3 * s} style={{ fill: C.cheek }} /></>}
      {sleepy
        ? <><path d={`M${x - g - e} ${y} q${e} ${e * 1.2} ${e * 2} 0`} style={line(2.6 * s)} /><path d={`M${x + g - e} ${y} q${e} ${e * 1.2} ${e * 2} 0`} style={line(2.6 * s)} /></>
        : <><circle cx={x - g} cy={y} r={e} style={{ fill: C.out }} /><circle cx={x + g} cy={y} r={e} style={{ fill: C.out }} />
          <circle cx={x - g + 1.2 * s} cy={y - 1.3 * s} r={1.3 * s} style={{ fill: '#fff' }} /><circle cx={x + g + 1.2 * s} cy={y - 1.3 * s} r={1.3 * s} style={{ fill: '#fff' }} /></>}
      <path d={`M${x - 5 * s} ${y + 6 * s} q${5 * s} ${5.5 * s} ${10 * s} 0`} style={line(2.6 * s)} />
    </g>
  );
}

// a 12-point burst: the sun's rays (the seal on the beach envelope uses the same burst, see beach.css)
const burst = (n = 12, r1 = 48, r2 = 33) => Array.from({ length: n * 2 }, (_, i) => {
  const a = (Math.PI * i) / n - Math.PI / 2, r = i % 2 ? r2 : r1;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const star5 = (r1 = 46, r2 = 22) => Array.from({ length: 10 }, (_, i) => {
  const a = (Math.PI * i) / 5 - Math.PI / 2, r = i % 2 ? r2 : r1;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(55 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

const SIGNS = {
  // the sun wears sunglasses: it's the beach
  sun: ({ a = 'sun' }) => <g><polygon points={burst()} style={o(a)} /><circle cx="50" cy="50" r="27" style={o(a)} />
    <ellipse cx="33" cy="57" rx="4.6" ry="3" style={{ fill: C.cheek }} /><ellipse cx="67" cy="57" rx="4.6" ry="3" style={{ fill: C.cheek }} />
    <path d="M28 42 H72" style={line(3.5)} />
    <path d="M29 41 H48 V45 Q48 55 38.5 55 Q29 55 29 45 Z M52 41 H71 V45 Q71 55 61.5 55 Q52 55 52 45 Z" style={o('lens', 3)} />
    <path d="M33 45 L37 49 M56 45 L60 49" style={{ ...line(2.4), stroke: '#fff' }} />
    <path d="M43 61 q7 6 14 0" style={line(3)} /></g>,
  moon: ({ a = 'sun' }) => <g><path d="M60 8 A43 43 0 1 0 93 66 A33 33 0 0 1 60 8 Z" style={o(a)} /><Face x={33} y={52} s={0.9} gap={7} sleepy /></g>,
  wave: ({ a = 'cobalt' }) => <path d="M2 60 Q14 44 26 56 Q38 68 50 54 Q62 40 74 54 Q86 68 98 56 V92 H2 Z" style={o(a)} />,
  // a scallop shell: a fan with a wavy rim, ribs running to the hinge
  shell: ({ a = 'coral' }) => <g>
    <path d="M50 86 L13 44 Q10 22 28 16 Q38 8 50 12 Q62 8 72 16 Q90 22 87 44 Z" style={o(a)} />
    <path d="M50 84 L28 22 M50 84 L40 14 M50 84 L60 14 M50 84 L72 22" style={line(3)} />
    <rect x="36" y="80" width="28" height="12" rx="5" style={o(a)} /></g>,
  umbrella: ({ a = 'coral', b = 'plate' }) => <g>
    <path d="M50 54 V88 Q50 95 43 95 Q37 95 37 89" style={line(7)} /><path d="M50 54 V88 Q50 95 43 95 Q37 95 37 89" style={{ ...line(3), stroke: C.plate }} />
    <path d="M6 54 A44 44 0 0 1 94 54 Q83 45 72 54 Q61 45 50 54 Q39 45 28 54 Q17 45 6 54 Z" style={o(a)} />
    <path d="M50 10 Q38 30 39 50 Q44 46 50 54 Q56 46 61 50 Q62 30 50 10 Z" style={o(b)} /></g>,
  castle: ({ a = 'sand', b = 'coral' }) => <g>
    <path d="M58 6 V24" style={line(3.5)} /><path d="M59 7 L78 13 L59 19 Z" style={o(b, 3.5)} />
    <path d="M10 92 V56 H18 V50 H26 V56 H34 V36 H40 V30 H46 V36 H54 V30 H60 V36 H66 V56 H74 V50 H82 V56 H90 V92 Z" style={o(a)} />
    <path d="M40 92 V76 A10 10 0 0 1 60 76 V92 Z" style={o('cobalt', 3.5)} />
    <circle cx="22" cy="68" r="3.4" style={{ fill: C.out }} /><circle cx="78" cy="68" r="3.4" style={{ fill: C.out }} /></g>,
  starfish: ({ a = 'sun' }) => <g><polygon points={star5()} style={o(a, 'var(--sw, 5.5)')} /><Face y={54} s={0.85} gap={8} /></g>,
  boat: ({ a = 'cobalt', b = 'coral' }) => <g>
    <path d="M54 10 V64" style={line(4)} /><path d="M52 14 Q30 38 20 60 H52 Z" style={o(b)} />
    <path d="M8 62 H92 Q86 86 72 88 H28 Q14 86 8 62 Z" style={o(a)} /><circle cx="50" cy="74" r="5" style={o('plate', 3)} /></g>,
  ball: ({ a = 'coral', b = 'sun' }) => <g>
    <circle cx="50" cy="50" r="42" style={o('plate')} />
    <path d="M50 8 Q30 30 30 50 Q30 70 50 92 A42 42 0 0 1 50 8 Z" style={o(a, 3.5)} />
    <path d="M50 8 Q70 30 70 50 Q70 70 50 92 A42 42 0 0 0 50 8 Z" style={o(b, 3.5)} />
    <circle cx="50" cy="50" r="42" style={line()} /><circle cx="50" cy="50" r="6" style={o('plate', 3)} /></g>,
  crab: ({ a = 'coral' }) => <g>
    <path d="M24 80 L14 88 M32 84 L26 93 M76 80 L86 88 M68 84 L74 93" style={line(4.5)} />
    <path d="M28 56 L20 44 M72 56 L80 44" style={line(4.5)} />
    <path d="M10 24 A12 12 0 1 0 30 34 L19 34 Z" style={o(a)} /><path d="M90 24 A12 12 0 1 1 70 34 L81 34 Z" style={o(a)} />
    <path d="M40 50 V36 M60 50 V36" style={line(3.5)} />
    <ellipse cx="50" cy="68" rx="34" ry="22" style={o(a)} />
    <circle cx="40" cy="32" r="7" style={o('plate', 3.5)} /><circle cx="60" cy="32" r="7" style={o('plate', 3.5)} />
    <circle cx="41" cy="33" r="3.4" style={{ fill: C.out }} /><circle cx="61" cy="33" r="3.4" style={{ fill: C.out }} />
    <ellipse cx="31" cy="72" rx="4.6" ry="3" style={{ fill: C.cheek }} /><ellipse cx="69" cy="72" rx="4.6" ry="3" style={{ fill: C.cheek }} />
    <path d="M42 66 q8 8 16 0" style={line(3)} /></g>,
  // seen from above: a rubber ring on the water, sunglasses on the sand, a parasol and a striped towel
  ring: ({ a = 'coral', b = 'plate' }) => <g>
    <circle cx="50" cy="50" r="44" style={o(b)} />
    {[0, 90, 180, 270].map(d => <path key={d} d="M50 6 A44 44 0 0 1 81.1 18.9 L64.1 35.9 A20 20 0 0 0 50 30 Z" transform={`rotate(${d} 50 50)`} style={o(a, 3)} />)}
    <circle cx="50" cy="50" r="44" style={line()} /><circle cx="50" cy="50" r="20" style={o('water')} />
    <path d="M18 40 Q22 26 34 18" style={{ ...line(4), stroke: '#fff' }} /></g>,
  sunglasses: ({ a = 'coral' }) => <g>
    <path d="M10 38 L16 10 M90 38 L84 10" style={line(9)} /><path d="M10 38 L16 10 M90 38 L84 10" style={{ ...line(4), stroke: col(a) }} />
    <path d="M42 36 H58 V44 H42 Z" style={o(a, 3.5)} />
    <path d="M5 32 H48 V50 Q48 74 26.5 74 Q5 74 5 50 Z M52 32 H95 V50 Q95 74 73.5 74 Q52 74 52 50 Z" style={o(a)} />
    <path d="M11 38 H42 V50 Q42 67 26.5 67 Q11 67 11 50 Z M58 38 H89 V50 Q89 67 73.5 67 Q58 67 58 50 Z" style={o('lens', 3)} />
    <path d="M17 45 L25 53 M64 45 L72 53" style={{ ...line(3.5), stroke: '#fff' }} /></g>,
  parasol: ({ a = 'coral', b = 'plate' }) => {
    const pt = k => { const t = (Math.PI / 4) * k - Math.PI / 2; return `${(50 + 45 * Math.cos(t)).toFixed(1)} ${(50 + 45 * Math.sin(t)).toFixed(1)}`; };
    return <g><polygon points={[0, 1, 2, 3, 4, 5, 6, 7].map(pt).join(' ')} style={o(b)} />
      {[0, 2, 4, 6].map(k => <path key={k} d={`M50 50 L${pt(k)} L${pt(k + 1)} Z`} style={o(a, 3)} />)}
      <polygon points={[0, 1, 2, 3, 4, 5, 6, 7].map(pt).join(' ')} style={line()} /><circle cx="50" cy="50" r="6" style={o('sun', 3)} /></g>;
  },
  towel: ({ a = 'cobalt', b = 'sun' }) => <g transform="rotate(-14 50 50)">
    <path d="M14 26 H8 M14 36 H8 M14 46 H8 M14 56 H8 M14 66 H8 M14 74 H8 M86 26 H92 M86 36 H92 M86 46 H92 M86 56 H92 M86 66 H92 M86 74 H92" style={line(3)} />
    <rect x="14" y="22" width="72" height="56" rx="5" style={{ fill: C.plate }} />
    <rect x="14" y="30" width="72" height="9" style={{ fill: col(a) }} /><rect x="14" y="45" width="72" height="9" style={{ fill: col(b) }} /><rect x="14" y="60" width="72" height="9" style={{ fill: col(a) }} />
    <rect x="14" y="22" width="72" height="56" rx="5" style={line()} /></g>,
  // more of the beach: a palm seen from above, flip-flops, a bucket and spade, a coconut to drink, footprints, gulls
  palm: () => <g>
    {[0, 60, 120, 180, 240, 300].map((d, i) => <g key={d} transform={`rotate(${d + 15} 50 50)`}>
      <path d="M50 50 Q34 36 38 14 L43 20 L42 8 L48 14 L50 1 L52 14 L58 8 L57 20 L62 14 Q66 36 50 50 Z" style={o(i % 2 ? 'leaf2' : 'leaf', 3.5)} />
      <path d="M50 48 L50 10" style={line(2.5)} /></g>)}
    <circle cx="45" cy="46" r="6.5" style={o('wood', 3)} /><circle cx="56" cy="47" r="6.5" style={o('wood', 3)} /><circle cx="50" cy="56" r="6.5" style={o('wood', 3)} /></g>,
  flipflops: () => <g>
    {[['coral', 'rotate(-10 30 52)'], ['sun', 'translate(38 0) rotate(10 30 52)']].map(([c, t]) => <g key={c} transform={t}>
      <path d="M30 10 Q44 10 44 34 Q44 52 40 70 Q38 92 28 92 Q16 92 16 70 Q14 50 16 34 Q16 10 30 10 Z" style={o(c)} />
      <path d="M18 46 L30 28 L42 46" style={line(7)} /><path d="M18 46 L30 28 L42 46" style={{ ...line(3), stroke: C.plate }} /></g>)}</g>,
  bucket: () => <g>
    <path d="M60 52 L88 8" style={line(7)} /><path d="M60 52 L88 8" style={{ ...line(3), stroke: C.wood }} />
    <path d="M80 4 Q96 2 96 12 L90 22 Q82 22 78 14 Z" style={o('cobalt', 3.5)} />
    <path d="M22 42 H78 L70 92 H30 Z" style={o('coral')} /><path d="M26 58 H74" style={line(3)} />
    <ellipse cx="50" cy="42" rx="28" ry="8" style={o('sand', 3.5)} />
    <path d="M24 44 Q50 4 76 44" style={line(3.5)} /></g>,
  drink: () => <g>
    <path d="M56 40 L72 8" style={line(8)} /><path d="M56 40 L72 8" style={{ ...line(4), stroke: C.coral }} />
    <circle cx="50" cy="62" r="32" style={o('wood')} /><ellipse cx="50" cy="44" rx="20" ry="8" style={o('plate', 3.5)} />
    <path d="M26 30 Q36 10 48 30 Z" style={o('sun', 3)} /><path d="M37 26 V44" style={line(2.5)} />
    <circle cx="40" cy="70" r="3" style={{ fill: C.out }} /><circle cx="60" cy="70" r="3" style={{ fill: C.out }} /><circle cx="50" cy="80" r="3" style={{ fill: C.out }} /></g>,
  steps: () => <g style={{ fill: C.print }}>
    {[[22, 80, -24], [40, 62, -12], [52, 40, -24], [70, 22, -12]].map(([x, y, r], i) => <g key={i} transform={`rotate(${r} ${x} ${y})`}>
      <ellipse cx={x} cy={y} rx="6" ry="9" /><circle cx={x - 4} cy={y - 12} r="2" /><circle cx={x} cy={y - 13} r="2" /><circle cx={x + 4} cy={y - 12} r="2" /></g>)}</g>,
  gull: () => <g><path d="M6 44 Q26 26 50 46 Q74 26 94 44 Q74 38 58 54 Q50 62 42 54 Q26 38 6 44 Z" style={o('plate', 3.5)} />
    <path d="M47 56 L50 64 L53 56 Z" style={o('sun', 2.5)} /></g>,
  // and of the water: a rubber duck, a surfboard, a turtle swimming, a kayak, a jellyfish, fish and a whale in the deep
  duck: () => <g>
    <path d="M14 60 Q12 86 48 88 Q84 88 86 66 Q86 56 76 56 L70 58 Q66 46 52 50 Q28 50 20 56 L8 50 Q8 58 14 60 Z" style={o('sun')} />
    <circle cx="66" cy="34" r="17" style={o('sun')} /><path d="M80 32 Q96 30 94 38 Q90 44 80 42 Z" style={o('coral', 3.5)} />
    <circle cx="70" cy="30" r="3.4" style={{ fill: C.out }} /><circle cx="71" cy="29" r="1.2" style={{ fill: '#fff' }} />
    <path d="M34 66 Q46 76 58 66" style={line(3)} /></g>,
  surfboard: () => <g transform="rotate(62 50 50)">
    <path d="M50 2 Q74 30 68 68 Q64 98 50 98 Q36 98 32 68 Q26 30 50 2 Z" style={o('sun')} />
    <path d="M50 8 V94" style={{ ...line(6), stroke: C.coral }} /></g>,
  turtle: () => <g>
    <ellipse cx="26" cy="36" rx="11" ry="7" transform="rotate(-35 26 36)" style={o('leaf')} /><ellipse cx="74" cy="36" rx="11" ry="7" transform="rotate(35 74 36)" style={o('leaf')} />
    <ellipse cx="30" cy="74" rx="9" ry="6" transform="rotate(35 30 74)" style={o('leaf')} /><ellipse cx="70" cy="74" rx="9" ry="6" transform="rotate(-35 70 74)" style={o('leaf')} />
    <path d="M50 84 L46 94 L54 94 Z" style={o('leaf', 3)} />
    <circle cx="50" cy="18" r="10" style={o('leaf')} /><circle cx="46" cy="16" r="2.2" style={{ fill: C.out }} /><circle cx="54" cy="16" r="2.2" style={{ fill: C.out }} />
    <ellipse cx="50" cy="55" rx="25" ry="29" style={o('leaf2')} />
    <path d="M50 40 L60 47 L60 61 L50 68 L40 61 L40 47 Z M50 26 V40 M60 47 L73 42 M60 61 L73 67 M50 68 V84 M40 61 L27 67 M40 47 L27 42" style={line(2.6)} /></g>,
  kayak: () => <g transform="rotate(-58 50 50)">
    <path d="M50 0 Q68 30 66 60 Q64 90 50 100 Q36 90 34 60 Q32 30 50 0 Z" style={o('coral')} />
    <ellipse cx="50" cy="54" rx="8" ry="13" style={o('cobalt', 3.5)} />
    <path d="M14 44 L86 64" style={line(7)} /><path d="M14 44 L86 64" style={{ ...line(3), stroke: C.wood }} />
    <ellipse cx="12" cy="43" rx="6" ry="9" transform="rotate(16 12 43)" style={o('sun', 3)} /><ellipse cx="88" cy="65" rx="6" ry="9" transform="rotate(16 88 65)" style={o('sun', 3)} /></g>,
  jelly: () => <g>
    <path d="M30 56 q-7 10 0 20 q7 10 0 20 M50 56 q-7 10 0 20 q7 10 0 20 M70 56 q-7 10 0 20 q7 10 0 20" style={line(4)} />
    <path d="M30 56 q-7 10 0 20 q7 10 0 20 M50 56 q-7 10 0 20 q7 10 0 20 M70 56 q-7 10 0 20 q7 10 0 20" style={{ ...line(1.8), stroke: C.jelly }} />
    <path d="M16 56 Q16 12 50 12 Q84 12 84 56 Q76 50 67 56 Q58 50 50 56 Q42 50 33 56 Q24 50 16 56 Z" style={o('jelly')} />
    <Face y={36} s={0.8} gap={8} /></g>,
  // a sandbar in the shallows with its own little palm
  island: () => <g>
    <path d="M8 60 Q4 40 26 36 Q40 22 60 30 Q86 28 92 52 Q98 74 72 78 Q50 90 28 80 Q10 78 8 60 Z" style={o('wet', 4)} />
    <path d="M14 58 Q12 44 30 42 Q42 30 58 36 Q80 34 84 52 Q88 68 68 70 Q50 80 32 72 Q16 70 14 58 Z" style={{ fill: 'var(--b-ground)' }} />
    <g transform="translate(22 10) scale(.56)">{SIGNS.palm()}</g></g>,
  // shadows under the water: no outline, just the water's darker tone
  fish: () => <g style={{ fill: C.wdark }}>
    <path d="M4 30 Q16 20 32 26 L42 18 L40 30 L42 42 L32 34 Q16 40 4 30 Z" /><path d="M40 56 Q56 44 76 52 L90 42 L86 56 L90 70 L76 60 Q56 68 40 56 Z" />
    <path d="M14 78 Q24 70 36 75 L44 69 L42 78 L44 87 L36 81 Q24 86 14 78 Z" /></g>,
  whale: () => <g style={{ fill: C.wlight }}>
    <path d="M4 56 Q8 28 44 28 Q78 28 84 50 L98 36 Q100 54 94 60 L100 74 L84 66 Q70 82 40 80 Q6 78 4 56 Z" />
    <path d="M30 66 Q38 72 46 66" style={{ fill: 'none', stroke: C.wdark, strokeWidth: 3, strokeLinecap: 'round' }} /><circle cx="26" cy="50" r="3" style={{ fill: C.wdark }} /></g>,
  // reveal day's burst behind the letter
  burst: ({ a = 'sun' }) => <polygon points={burst(16, 48, 37)} style={o(a, 'var(--sw, 2)')} />,
  spark: ({ a = 'sun' }) => <path d="M50 6 Q55 42 94 50 Q55 58 50 94 Q45 58 6 50 Q45 42 50 6 Z" style={o(a, 'var(--sw, 5)')} />,
};

export function Sign({ name, a, b, className = '', style, title }) {
  const S = SIGNS[name];
  return (
    <svg className={'sign sign--' + name + (className ? ' ' + className : '')} viewBox="-4 -4 108 108" style={style} aria-hidden={title ? undefined : 'true'} role={title ? 'img' : undefined} aria-label={title}>
      <S a={a} b={b} />
    </svg>
  );
}

// the pseudonym: computed in the browser from the JUNIOR's id only, never from the senior (a junior can read every
// senior's name, so a sign derived from the senior could be matched back to them). Nothing is stored.
const PSEUDO = [['sun', 'sun'], ['shell', 'coral'], ['umbrella', 'coral'], ['castle', 'sand'], ['starfish', 'sun'], ['boat', 'cobalt'], ['ball', 'coral'], ['crab', 'coral']];
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const pairSignOf = seed => PSEUDO[hash(seed) % PSEUDO.length][0];
// the bare mark, for reveal day's seal
export function PairMark({ seed, className }) {
  const [name, a] = PSEUDO[hash(seed) % PSEUDO.length];
  return <Sign name={name} a={a} className={className} />;
}
export function PairSign({ seed, mine }) {
  const [name, a] = PSEUDO[hash(seed) % PSEUDO.length];
  return (
    <span className="pair-sign" data-sign={name}>
      <span className="pair-sign__disc"><Sign name={name} a={a} className="pair-sign__mark" /></span>
      <span className="pair-sign__label">{mine ? 'ลายเซ็นที่น้องเห็น' : 'ลายเซ็นลับของพี่'}</span>
    </span>
  );
}

// the shore seen from above: wet sand, a foam line, shallow water, then deep water, with ripples; tiled sideways
const W = y => `Q30 ${y - 12} 60 ${y} T120 ${y} T180 ${y} T240 ${y}`;
function Shore() {
  const id = 'shore' + useId().replace(/:/g, '');
  return (
    <svg className="bs-sea" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id={id} width="240" height="200" patternUnits="userSpaceOnUse">
          <path d={`M0 10 ${W(10)} V200 H0 Z`} style={{ fill: 'var(--b-wet)' }} />
          <path d={`M0 28 ${W(28)} V200 H0 Z`} style={{ fill: 'var(--b-shallow)' }} />
          <path d={`M0 90 ${W(90)} V200 H0 Z`} style={{ fill: 'var(--b-deep)' }} />
          {/* the foam line runs past both tile edges so neighbouring tiles join without a notch */}
          <path d={`M-60 28 Q-30 40 0 28 ${W(28)} T300 28`} style={{ fill: 'none', stroke: C.out, strokeWidth: 15 }} />
          <path d={`M-60 28 Q-30 40 0 28 ${W(28)} T300 28`} style={{ fill: 'none', stroke: 'var(--b-foam)', strokeWidth: 8 }} />
          <path d="M26 58 q8 -6 16 0 q8 6 16 0 M146 70 q8 -6 16 0 q8 6 16 0" style={{ fill: 'none', stroke: 'var(--b-ripple)', strokeWidth: 3.5, strokeLinecap: 'round' }} />
          <path d="M84 118 q8 -6 16 0 q8 6 16 0 M196 138 q8 -6 16 0 M20 150 q8 -6 16 0" style={{ fill: 'none', stroke: 'var(--b-ripple-2)', strokeWidth: 3.5, strokeLinecap: 'round' }} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

// water tones: soft-edged shoals (lighter, shallower) and holes (darker, deeper) lying in the water, stretched to fit
const PATCH = ['M10 50 Q6 22 34 16 Q56 2 76 18 Q98 28 92 54 Q98 80 70 86 Q46 98 26 84 Q4 74 10 50 Z',
  'M6 44 Q14 14 44 20 Q70 8 88 28 Q100 48 84 66 Q72 92 42 84 Q12 86 8 64 Q0 54 6 44 Z'];
const Patch = ({ k = 0, tone = 'light', className }) => (
  <svg className={'bs-patch ' + className} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d={PATCH[k]} style={{ fill: `var(--w-${tone})` }} />
  </svg>
);

// water ripples: rings spread from where you tap or click the water, a light trail follows the mouse over it, and
// the floating things send out a ring now and then. Rings are drawn in the scene layer of the section that was
// touched, under the floating things and the content. Nothing runs outside the beach world or with reduced motion.
const WATER = 'main#main[data-view="home"] > :is(section.how-sec, section.statement, section#secret, section.closer), main#main[data-view="home"] > section.hero-app';
const still = () => !document.documentElement.classList.contains('beach') || matchMedia('(prefers-reduced-motion: reduce)').matches;
function ripple(scene, x, y, size) {
  if (scene.querySelectorAll(':scope > .bs-ripple').length > 18) return;
  const r = scene.getBoundingClientRect(), el = document.createElement('span');
  el.className = 'bs-ripple'; el.style.cssText = `left:${x - r.left}px;top:${y - r.top}px;--rs:${size}px`;
  scene.insertBefore(el, scene.querySelector(':scope > :is(.bs-lie, .bs-bob, .bs-swim, .bs-float)'));
  el.addEventListener('animationend', e => { if (e.pseudoElement === '::after' || !e.pseudoElement) el.remove(); });
  setTimeout(() => el.remove(), 2600);
}
// a point is on the water when it is inside a water section, and in the hero only below the foam line
function waterAt(x, y) {
  const el = document.elementFromPoint(x, y), sec = el && el.closest(WATER);
  if (!sec) return null;
  const scene = sec.querySelector(':scope > .beach-scene');
  if (!scene) return null;
  if (sec.classList.contains('hero-app')) { const sea = scene.querySelector('.bs-sea').getBoundingClientRect(); if (y < sea.top + 30) return null; }
  return scene;
}
function WaterRipples() {
  useEffect(() => {
    let last = 0, lx = 0, ly = 0;
    const down = e => { if (still()) return; const sc = waterAt(e.clientX, e.clientY); if (sc) ripple(sc, e.clientX, e.clientY, 150); };
    const move = e => {
      if (e.pointerType !== 'mouse' || still()) return;
      const t = performance.now();
      if (t - last < 110 || Math.hypot(e.clientX - lx, e.clientY - ly) < 36) return;
      const sc = waterAt(e.clientX, e.clientY); if (!sc) return;
      last = t; lx = e.clientX; ly = e.clientY; ripple(sc, e.clientX, e.clientY, 64);
    };
    // the floating things: every so often one in view sends out a slow ring
    const tick = setInterval(() => {
      if (still() || document.hidden) return;
      const vis = [...document.querySelectorAll('.beach-scene .bs-bob, .beach-scene .bs-turtle-0, .beach-scene .bs-turtle-b')].filter(f => {
        const b = f.getBoundingClientRect(); return b.width && b.bottom > 0 && b.top < innerHeight; });
      if (!vis.length) return;
      const f = vis[Math.floor(Math.random() * vis.length)], b = f.getBoundingClientRect();
      ripple(f.closest('.beach-scene'), b.left + b.width / 2, b.top + b.height / 2, b.width * 2.1);
    }, 1400);
    addEventListener('pointerdown', down, { passive: true }); addEventListener('pointermove', move, { passive: true });
    return () => { removeEventListener('pointerdown', down); removeEventListener('pointermove', move); clearInterval(tick); };
  }, []);
  return null;
}

// scenery: the beach seen from above along the bottom of the hero (towel, parasol, sunglasses, flip-flops, a bucket,
// a coconut, footprints and a palm on the sand; a ring, ball, duck and surfboard on the water), the sun in sunglasses
// and gulls up top; then the water sections' own things (fish, a turtle, a kayak, jellyfish, a whale in the deep)
export function BeachScene({ variant = 'hero' }) {
  const [world] = useWorld();
  const on = world === 'beach' && !isAdminView();
  // a scene that has left the screen stops animating
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle('is-off', !e.isIntersecting), { rootMargin: '120px' });
    io.observe(el);
    return () => io.disconnect();
  }, [on]);
  // the default world never mounts the scenery (nor its ripple timer)
  if (!on) return null;
  return (
    <div ref={ref} className={'beach-scene beach-scene--' + variant} aria-hidden="true">
      {variant === 'hero' && <>
        <WaterRipples />
        <Sign name="sun" className="bs-sun is-day" />
        <Sign name="moon" className="bs-moon is-night" />
        <Sign name="spark" className="bs-spark bs-spark--1 is-night" />
        <Sign name="spark" className="bs-spark bs-spark--2 is-night" />
        <Sign name="spark" className="bs-spark bs-spark--3 is-night" />
      </>}
      {(variant === 'hero' || variant === 'band') && <Shore />}
      {/* out on the water in the middle of the landing page: rings and a ball drifting */}
      {variant === 'sea-0' && <><Patch className="bs-p01" /><Patch k={1} tone="dark" className="bs-p02" /><Patch k={1} className="bs-p03" /><Patch tone="dark" className="bs-p04" />
        <Sign name="fish" className="bs-swim bs-fish-01" /><Sign name="fish" className="bs-swim bs-fish-02" />
        <Sign name="duck" className="bs-bob bs-duck-0" /><Sign name="turtle" className="bs-swim bs-turtle-0" />
        <Sign name="island" className="bs-island" /><Sign name="fish" className="bs-swim bs-fish-03" />
        <Sign name="ball" className="bs-bob bs-ball-0" /><Sign name="surfboard" className="bs-bob bs-surf-0" /></>}
      {variant === 'deep' && <><Patch k={1} className="bs-pd1" /><Patch tone="dark" className="bs-pd2" /><Patch className="bs-pd3" />
        <Sign name="whale" className="bs-swim bs-whale" /><Sign name="fish" className="bs-swim bs-fish-d" /><Sign name="jelly" className="bs-bob bs-jelly-d" /></>}
      {variant === 'sea-a' && <><Patch k={1} className="bs-pa1" /><Patch tone="dark" className="bs-pa2" /><Sign name="fish" className="bs-swim bs-fish-a" />
        <Sign name="ring" className="bs-bob bs-ring-a" /><Sign name="ball" className="bs-bob bs-ball-a" /><Sign name="kayak" className="bs-bob bs-kayak-a" /></>}
      {variant === 'sea-b' && <><Patch tone="dark" className="bs-pb1" /><Patch k={1} className="bs-pb2" /><Sign name="fish" className="bs-swim bs-fish-b" />
        <Sign name="ring" a="sun" className="bs-bob bs-ring-b" /><Sign name="ball" className="bs-bob bs-ball-b" />
        <Sign name="jelly" className="bs-bob bs-jelly-b" /><Sign name="turtle" className="bs-swim bs-turtle-b" /></>}
      {variant === 'hero' && <>
        <Sign name="towel" className="bs-lie bs-towel" />
        <Sign name="parasol" className="bs-lie bs-parasol" />
        <Sign name="sunglasses" className="bs-lie bs-glasses" />
        <Sign name="starfish" className="bs-lie bs-star" />
        <Sign name="shell" className="bs-lie bs-shell" />
        <Sign name="crab" className="bs-float bs-crab" />
        <Sign name="drink" className="bs-lie bs-drink" />
        <Sign name="flipflops" className="bs-lie bs-flops" />
        <Sign name="steps" className="bs-lie bs-steps" />
        <Sign name="bucket" className="bs-lie bs-bucket" />
        <Sign name="palm" className="bs-lie bs-palm" />
        <Sign name="gull" className="bs-float bs-gull bs-gull--1 is-day" />
        <Sign name="gull" className="bs-float bs-gull bs-gull--2 is-day" />
        <Sign name="ring" className="bs-bob bs-ring" />
        <Sign name="ball" className="bs-bob bs-ball" />
        <Sign name="duck" className="bs-bob bs-duck" />
        <Sign name="surfboard" className="bs-bob bs-surf" />
      </>}
    </div>
  );
}
