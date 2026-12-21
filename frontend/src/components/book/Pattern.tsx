/** Small seeded generator, so a topic always gets the same cover. */
function random(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const T = 20;
const SHAPES: ((fill: string, second: string) => React.ReactNode)[] = [
  (f) => <path d={`M0 0H${T}A${T} ${T} 0 0 1 0 ${T}Z`} fill={f} />, // quarter disc
  (f, s) => ( // rainbow quarter
    <>
      <path d={`M0 0H${T}A${T} ${T} 0 0 1 0 ${T}Z`} fill={f} />
      <path d="M0 0H13A13 13 0 0 1 0 13Z" fill={s} />
      <path d="M0 0H6A6 6 0 0 1 0 6Z" fill={f} />
    </>
  ),
  (f) => <path d={`M0 0H${T}V10A10 10 0 0 1 0 10Z`} fill={f} />, // arch
  (f) => <path d={`M0 0H${T}L0 ${T}Z`} fill={f} />, // triangle
  (f) => <path d="M0 0H20V4H0ZM0 8H20V12H0ZM0 16H20V20H0Z" fill={f} />, // stripes
  (f) => <path d={`M0 0A${T} ${T} 0 0 1 ${T} ${T}A${T} ${T} 0 0 1 0 0Z`} fill={f} />, // leaf
  (f) => <circle cx="10" cy="10" r="7" fill={f} />,
];

/** Cut-paper tiles. `family` (the chapter) picks the shapes, `seed` (the topic) arranges them. */
export function Pattern({ seed, family, cols, rows, className }: { seed: string; family: string; cols: number; rows: number; className?: string }) {
  const f = random(family);
  const first = Math.floor(f() * SHAPES.length);
  const family3 = [first, (first + 1 + Math.floor(f() * 3)) % SHAPES.length, (first + 4 + Math.floor(f() * 2)) % SHAPES.length];
  const colours = ["var(--book-a)", "var(--book-b)", "var(--book-c)"];
  const r = random(seed);
  const pick = <V,>(list: V[]) => list[Math.floor(r() * list.length)];

  return (
    <svg viewBox={`0 0 ${cols * T} ${rows * T}`} preserveAspectRatio="xMidYMid slice" aria-hidden className={className} shapeRendering="geometricPrecision">
      {Array.from({ length: cols * rows }, (_, i) => {
        const ground = r() < 0.45 ? "none" : pick(colours);
        const fill = pick(colours.filter((c) => c !== ground));
        const second = ground === "none" ? "var(--book)" : ground;
        return (
          <g key={i} transform={`translate(${(i % cols) * T} ${Math.floor(i / cols) * T})`}>
            {ground !== "none" && <rect width={T + 0.2} height={T + 0.2} fill={ground} />}
            <g transform={`rotate(${Math.floor(r() * 4) * 90} 10 10)`}>{SHAPES[pick(family3)](fill, second)}</g>
          </g>
        );
      })}
    </svg>
  );
}
