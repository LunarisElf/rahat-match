// The beach world's shared sign set: hard-edged geometric beach signs in one fixed palette, never blended.
// Every sign is drawn on a 100×100 box in flat fills; colours come from the world's CSS variables.
// A secret senior signs their junior's card with one sign (PairSign) until reveal day.
const C = { cobalt: 'var(--b-cobalt)', coral: 'var(--b-coral)', sun: 'var(--b-sun)', ink: 'var(--b-ink)', plate: 'var(--b-plate)' };
const f = c => ({ fill: C[c] || c });

// a 12-point burst: the sun, and the seal on the beach envelope
const burst = (n = 12, r1 = 50, r2 = 34) => Array.from({ length: n * 2 }, (_, i) => {
  const a = (Math.PI * i) / n - Math.PI / 2, r = i % 2 ? r2 : r1;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const star5 = (r1 = 48, r2 = 20) => Array.from({ length: 10 }, (_, i) => {
  const a = (Math.PI * i) / 5 - Math.PI / 2, r = i % 2 ? r2 : r1;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(54 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

const SIGNS = {
  sun: ({ a = 'sun' }) => <polygon points={burst()} style={f(a)} />,
  wave: ({ a = 'cobalt' }) => <path d="M0 56 A12.5 12.5 0 0 1 25 56 A12.5 12.5 0 0 1 50 56 A12.5 12.5 0 0 1 75 56 A12.5 12.5 0 0 1 100 56 V86 H0 Z" style={f(a)} />,
  // a scallop shell: a fan of five ribs meeting at the hinge, with the hinge ears
  shell: ({ a = 'coral' }) => <g style={f(a)}>{[-56, -28, 0, 28, 56].map(d => <path key={d} d="M50 84 L39 22 A12 12 0 0 1 61 22 Z" transform={`rotate(${d} 50 84)`} />)}<path d="M34 78 H66 V92 H34 Z" /></g>,
  umbrella: ({ a = 'coral', b = 'plate' }) => <g><path d="M6 52 A44 44 0 0 1 94 52 Z" style={f(a)} /><path d="M50 8 L38 52 H62 Z" style={f(b)} /><rect x="47" y="52" width="6" height="40" style={f('ink')} /></g>,
  castle: ({ a = 'cobalt', b = 'coral' }) => <g><path d="M8 92 V58 H26 V40 H44 V24 H56 V40 H74 V58 H92 V92 Z" style={f(a)} /><path d="M56 8 L76 14 L56 20 Z" style={f(b)} /><rect x="54" y="8" width="3" height="16" style={f('ink')} /></g>,
  starfish: ({ a = 'sun' }) => <polygon points={star5()} style={f(a)} />,
  boat: ({ a = 'cobalt', b = 'coral' }) => <g><path d="M10 64 H90 L76 86 H24 Z" style={f(a)} /><path d="M52 10 V60 H18 Z" style={f(b)} /><rect x="51" y="10" width="4" height="54" style={f('ink')} /></g>,
  ball: ({ a = 'coral', b = 'sun' }) => <g><path d="M50 6 A44 44 0 0 1 50 94 Z" style={f(a)} /><path d="M50 6 A44 44 0 0 0 50 94 Z" style={f(b)} /></g>,
  crab: ({ a = 'coral' }) => <g style={f(a)}><path d="M18 74 A32 26 0 0 1 82 74 Z" /><path d="M14 30 A13 13 0 1 0 27 43 L14 43 Z" /><path d="M86 30 A13 13 0 1 1 73 43 L86 43 Z" /><rect x="24" y="44" width="5" height="18" /><rect x="71" y="44" width="5" height="18" /><rect x="12" y="74" width="14" height="5" /><rect x="74" y="74" width="14" height="5" /><circle cx="40" cy="44" r="5" style={f('ink')} /><circle cx="60" cy="44" r="5" style={f('ink')} /></g>,
  moon: ({ a = 'sun' }) => <path d="M62 8 A42 42 0 1 0 92 70 A34 34 0 0 1 62 8 Z" style={f(a)} />,
  spark: ({ a = 'sun' }) => <path d="M50 4 L58 42 L96 50 L58 58 L50 96 L42 58 L4 50 L42 42 Z" style={f(a)} />,
};

export function Sign({ name, a, b, className = '', style, title }) {
  const S = SIGNS[name];
  return (
    <svg className={'sign sign--' + name + (className ? ' ' + className : '')} viewBox="0 0 100 100" style={style} aria-hidden={title ? undefined : 'true'} role={title ? 'img' : undefined} aria-label={title}>
      <S a={a} b={b} />
    </svg>
  );
}

// the pseudonym: computed in the browser from the JUNIOR's id only, never from the senior (a junior can read every
// senior's name, so a sign derived from the senior could be matched back to them). Nothing is stored.
const PSEUDO = [['sun', 'sun'], ['shell', 'coral'], ['umbrella', 'coral'], ['castle', 'cobalt'], ['starfish', 'sun'], ['boat', 'cobalt'], ['ball', 'coral'], ['crab', 'coral']];
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const pairSignOf = seed => PSEUDO[hash(seed) % PSEUDO.length][0];
export function PairSign({ seed, mine }) {
  const [name, a] = PSEUDO[hash(seed) % PSEUDO.length];
  return (
    <span className="pair-sign" data-sign={name}>
      <Sign name={name} a={a} className="pair-sign__mark" />
      <span className="pair-sign__label">{mine ? 'ลายเซ็นลับของคุณ' : 'ลายเซ็นลับของพี่'}</span>
    </span>
  );
}

// scenery: the hero's sea band with signs hovering above it; one composition, day and night share it
export function BeachScene({ variant = 'hero' }) {
  return (
    <div className={'beach-scene beach-scene--' + variant} aria-hidden="true">
      {variant === 'hero' && <>
        <Sign name="sun" className="bs-sun is-day" />
        <Sign name="moon" className="bs-moon is-night" />
        <Sign name="spark" className="bs-spark bs-spark--1 is-night" />
        <Sign name="spark" className="bs-spark bs-spark--2 is-night" />
        <Sign name="spark" className="bs-spark bs-spark--3 is-night" />
        <Sign name="shell" className="bs-float bs-shell" />
        <Sign name="starfish" className="bs-float bs-star" />
        <Sign name="umbrella" a="cobalt" b="coral" className="bs-float bs-umbrella" />
        <Sign name="castle" className="bs-float bs-castle" />
        <Sign name="crab" className="bs-float bs-crab" />
        <Sign name="ball" className="bs-float bs-ball" />
      </>}
      <div className="bs-sea" />
    </div>
  );
}
