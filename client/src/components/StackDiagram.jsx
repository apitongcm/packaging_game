// Cross-section of a 2.5D package with HBM. Inline SVG so it works offline and in slides.
export default function StackDiagram() {
  const t = (x, y, s, c = '#cbd5e1', a = 'middle') => <text x={x} y={y} fill={c} fontSize="11" textAnchor={a} fontFamily="system-ui,sans-serif">{s}</text>;
  const layers = [0, 1, 2, 3, 4];
  return (
    <div className="overflow-x-auto">
    <svg viewBox="0 0 620 330" className="w-full min-w-[30rem]" role="img" aria-label="Cross-section of a 2.5D package: organic substrate, silicon interposer with TSVs, a GPU die and an HBM stack of DRAM dies on a base die">
      <rect x="20" y="262" width="580" height="26" rx="4" fill="#14532d" /> {t(310, 279, 'Organic substrate', '#bbf7d0')}
      {[...Array(12)].map((_, i) => <circle key={i} cx={50 + i * 48} cy="300" r="6" fill="#64748b" />)} {t(310, 322, 'BGA balls to the board', '#94a3b8')}
      {[...Array(14)].map((_, i) => <circle key={i} cx={46 + i * 40} cy="254" r="4" fill="#fbbf24" />)}
      <rect x="40" y="222" width="540" height="26" rx="3" fill="#0e7490" /> {t(310, 239, 'Silicon interposer', '#cffafe')}
      {[...Array(10)].map((_, i) => <line key={i} x1={66 + i * 54} y1="224" x2={66 + i * 54} y2="246" stroke="#facc15" strokeWidth="2" />)}
      <path d="M170 225 C 220 205, 260 205, 330 225" stroke="#67e8f9" strokeWidth="2" fill="none" strokeDasharray="4 3" /> {t(250, 200, 'wide, short links', '#67e8f9')}
      {[...Array(16)].map((_, i) => <circle key={i} cx={64 + i * 10} cy="214" r="2.2" fill="#fde68a" />)}
      {[...Array(10)].map((_, i) => <circle key={i} cx={366 + i * 10} cy="214" r="2.2" fill="#fde68a" />)}
      <rect x="60" y="170" width="170" height="40" rx="3" fill="#1e3a8a" stroke="#3b82f6" /> {t(145, 195, 'GPU die', '#dbeafe')}
      <rect x="360" y="196" width="110" height="14" rx="2" fill="#6d28d9" /> {t(415, 207, 'base (logic) die', '#ede9fe')}
      {layers.map((i) => <rect key={i} x="364" y={178 - i * 18} width="102" height="14" rx="2" fill={i % 2 ? '#c084fc' : '#a855f7'} />)}
      {[380, 415, 450].map((x) => <line key={x} x1={x} y1="102" x2={x} y2="212" stroke="#facc15" strokeWidth="3" />)}
      {t(415, 92, 'HBM stack: 8 to 12 DRAM dies', '#e9d5ff')}
      {t(530, 150, 'TSVs: vertical wires', '#fde047', 'start')}
      <line x1="526" y1="147" x2="452" y2="140" stroke="#fde047" /> 
      {t(95, 160, 'micro-bumps join die to interposer', '#fde68a', 'start')}
      {t(310, 14, 'Why it matters: the HBM sits millimetres from the GPU, so a very wide bus is possible and cheap in energy.', '#94a3b8')}
    </svg>
    </div>
  );
}
