import { useState } from 'react';
import { KART_COLORS } from '@shared/config/gameConfig.js';
import { cssColor } from '../utils/format.js';
import StackDiagram from './StackDiagram.jsx';
import { detectTouch, useViewport } from '../hooks/useViewport.js';

function Choice({ label, options, value, onChange }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <span className="text-slate-300">{label}</span>
      <div className="flex gap-2">
        {options.map((o) => (
          <button key={o.value} onClick={() => onChange(o.value)}
            className={`min-h-10 min-w-14 touch-manipulation rounded-md border px-3 py-1.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan ${value === o.value ? 'border-neon-cyan bg-neon-cyan/15 text-neon-cyan' : 'border-board-700 text-slate-400 hover:border-slate-500'}`}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function MainMenu({ onStart }) {
  const [laps, setLaps] = useState(3);
  const [difficulty, setDifficulty] = useState('normal');
  const [learn, setLearn] = useState(false);
  const [touchControls, setTouchControls] = useState(detectTouch); // on by default for phones and tablets
  const [autoGas, setAutoGas] = useState(true);
  const { portrait, small } = useViewport();

  const start = () => {
    if (touchControls) { // go fullscreen where the browser allows it (Android/desktop; iPhone Safari ignores it)
      try { Promise.resolve(document.documentElement.requestFullscreen?.()).catch(() => {}); } catch { /* ignore */ }
    }
    onStart({ laps, difficulty, touchControls, autoGas });
  };

  const wide = small && !portrait; // short landscape (phone on its side): two columns
  const controlsHelp = (
<dl className={`grid max-w-3xl grid-cols-1 gap-x-8 gap-y-1 text-sm text-slate-400 ${wide ? 'text-xs' : 'mb-6 sm:grid-cols-2'}`}>
        <div><dt className="inline font-semibold text-slate-200">Drive: </dt><dd className="inline">{touchControls ? `◀ ▶ to steer${autoGas ? ' (the kart accelerates by itself)' : ', GAS and BRAKE'}` : 'W A S D or arrow keys'}</dd></div>
        <div><dt className="inline font-semibold text-slate-200">Use item: </dt><dd className="inline">{touchControls ? 'tap the item button' : 'Space or E'}</dd></div>
        <div><dt className="inline font-semibold text-slate-200">Quiz gates: </dt><dd className="inline">the race freezes until you answer or the timer ends{touchControls ? '' : ' (keys 1 to 4)'}</dd></div>
        <div><dt className="inline font-semibold text-slate-200">Pause: </dt><dd className="inline">{touchControls ? 'the pause button (top right)' : 'Esc'}</dd></div>
      </dl>
  );

  return (
    <main className={`circuit-bg flex h-full overflow-auto p-4 sm:p-6 ${wide ? 'flex-row justify-center gap-8' : 'flex-col items-center gap-6'}`}
      style={{ paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))' }}>
      <div className={`flex flex-col items-center gap-4 ${wide ? 'my-auto w-1/2 max-w-md' : ''}`}>
      <header className={`text-center ${wide ? '' : 'mt-6'}`}>
        <h1 className={`neon-title font-display font-black tracking-wide text-white ${wide ? 'text-4xl' : 'text-5xl sm:text-7xl'}`}>HBM <span className="text-neon-cyan">CIRCUIT</span> RUSH</h1>
        <p className={`text-slate-400 ${wide ? 'mt-2 text-sm' : 'mt-3'}`}>Race through a chip package. Learn why memory sits right next to the GPU.</p>
      </header>
      <div className="flex gap-2" aria-hidden="true">
        {KART_COLORS.map((c) => <span key={c.name} className="h-3 w-10 rounded-sm" style={{ background: cssColor(c.hex), boxShadow: `0 0 12px ${cssColor(c.hex)}` }} />)}
      </div>

      {wide && controlsHelp}
      </div>
      <div className={`flex w-full flex-col items-center gap-4 ${wide ? 'my-auto max-w-md' : ''}`}>
      <section className={`w-full max-w-md rounded-xl border border-board-700 bg-board-900/80 backdrop-blur ${wide ? 'space-y-2 p-3' : 'space-y-4 p-6'}`}>
        <Choice label="Laps" value={laps} onChange={setLaps} options={[{ value: 1, label: '1' }, { value: 3, label: '3' }, { value: 5, label: '5' }]} />
        <Choice label="Bot difficulty" value={difficulty} onChange={setDifficulty} options={[{ value: 'easy', label: 'Easy' }, { value: 'normal', label: 'Normal' }, { value: 'hard', label: 'Hard' }]} />
        <Choice label="On-screen controls" value={touchControls} onChange={setTouchControls} options={[{ value: true, label: 'On' }, { value: false, label: 'Off' }]} />
        {touchControls && <Choice label="Auto-accelerate" value={autoGas} onChange={setAutoGas} options={[{ value: true, label: 'On' }, { value: false, label: 'Off' }]} />}
        {touchControls && portrait && small && <p className="text-xs text-slate-400">Tip: turn your phone sideways for a wider view of the track.</p>}
        <button onClick={start}
          className="min-h-12 w-full rounded-lg bg-neon-cyan py-3 font-display text-lg font-bold text-board-950 shadow-[0_0_24px_rgba(34,211,238,0.45)] transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
          Start race
        </button>
        <button onClick={() => setLearn((v) => !v)} aria-expanded={learn}
          className="min-h-11 w-full touch-manipulation rounded-lg border border-board-700 py-2 font-semibold text-slate-300 hover:border-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan">
          {learn ? 'Hide' : 'Show'} how the package works
        </button>
      </section>

      {learn && (
        <section className="w-full max-w-3xl rounded-xl border border-board-700 bg-board-900/80 p-5">
          <StackDiagram />
        </section>
      )}

      </div>
      {!wide && controlsHelp}
    </main>
  );
}
