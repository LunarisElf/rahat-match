// The beach world's shared sign set: cartoon beach characters in one fixed palette, each with a thick ink outline.
// Every sign is drawn on a 100×100 box; colours come from the world's CSS variables (--b-*), the outline from
// --b-outline and its width from --sw (big signs set a thinner --sw so the outline stays the same weight on screen).
// A secret senior signs their junior's card with one sign (PairSign) until reveal day.
import { useId } from 'react';

const C = { cobalt: 'var(--b-cobalt)', coral: 'var(--b-coral)', sun: 'var(--b-sun)', ink: 'var(--b-ink)', plate: 'var(--b-plate)', sand: 'var(--b-sand)', cheek: 'var(--b-cheek)', out: 'var(--b-outline)', water: 'var(--b-shallow)', lens: 'var(--b-lens)' };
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
export function PairSign({ seed, mine }) {
  const [name, a] = PSEUDO[hash(seed) % PSEUDO.length];
  return (
    <span className="pair-sign" data-sign={name}>
      <span className="pair-sign__disc"><Sign name={name} a={a} className="pair-sign__mark" /></span>
      <span className="pair-sign__label">{mine ? 'ลายเซ็นลับของคุณ' : 'ลายเซ็นลับของพี่'}</span>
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

// scenery: the beach seen from above along the bottom of the hero (a towel, parasol and sunglasses on the sand, a
// rubber ring and a ball on the water), the sun in sunglasses up top; one composition, day and night share it
export function BeachScene({ variant = 'hero' }) {
  return (
    <div className={'beach-scene beach-scene--' + variant} aria-hidden="true">
      {variant === 'hero' && <>
        <Sign name="sun" className="bs-sun is-day" />
        <Sign name="moon" className="bs-moon is-night" />
        <Sign name="spark" className="bs-spark bs-spark--1 is-night" />
        <Sign name="spark" className="bs-spark bs-spark--2 is-night" />
        <Sign name="spark" className="bs-spark bs-spark--3 is-night" />
      </>}
      {(variant === 'hero' || variant === 'band') && <Shore />}
      {/* out on the water in the middle of the landing page: rings and a ball drifting */}
      {variant === 'sea-0' && <><Patch className="bs-p01" /><Patch k={1} tone="dark" className="bs-p02" /><Patch k={1} className="bs-p03" /><Patch tone="dark" className="bs-p04" /></>}
      {variant === 'deep' && <><Patch k={1} className="bs-pd1" /><Patch tone="dark" className="bs-pd2" /><Patch className="bs-pd3" /></>}
      {variant === 'sea-a' && <><Patch k={1} className="bs-pa1" /><Patch tone="dark" className="bs-pa2" />
        <Sign name="ring" className="bs-bob bs-ring-a" /><Sign name="ball" className="bs-bob bs-ball-a" /></>}
      {variant === 'sea-b' && <><Patch tone="dark" className="bs-pb1" /><Patch k={1} className="bs-pb2" />
        <Sign name="ring" a="sun" className="bs-bob bs-ring-b" /><Sign name="ball" className="bs-bob bs-ball-b" /></>}
      {variant === 'hero' && <>
        <Sign name="towel" className="bs-lie bs-towel" />
        <Sign name="parasol" className="bs-lie bs-parasol" />
        <Sign name="sunglasses" className="bs-lie bs-glasses" />
        <Sign name="starfish" className="bs-lie bs-star" />
        <Sign name="shell" className="bs-lie bs-shell" />
        <Sign name="crab" className="bs-float bs-crab" />
        <Sign name="ring" className="bs-bob bs-ring" />
        <Sign name="ball" className="bs-bob bs-ball" />
      </>}
    </div>
  );
}
