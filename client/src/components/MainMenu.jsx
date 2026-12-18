import { createContext, useContext, useState } from 'react';
import { KART_COLORS } from '@shared/config/gameConfig.js';
import { cssColor } from '../utils/format.js';
import StackDiagram from './StackDiagram.jsx';
import { detectTouch, useViewport } from '../hooks/useViewport.js';
import { TiltController } from '../engine/tilt.js';

const StackCtx = createContext(0); // 0 = normal rows, 1 = stacked (short landscape), 2 = stacked + extra compact // short landscape: label above the buttons so rows can sit in two columns

function Choice({ label, options, value, onChange }) {
  const stack = useContext(StackCtx);
  return (
    <div className={stack ? 'flex flex-col gap-0.5' : 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2'}>
      <span className={stack ? `${stack === 2 ? 'text-xs' : 'text-sm'} text-slate-300` : 'text-slate-300'}>{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={String(o.value)} onClick={() => onChange(o.value)}
            className={`${stack === 2 ? 'min-h-8 min-w-12 px-2' : stack ? 'min-h-9 min-w-14 px-2.5' : 'min-h-10 min-w-14 px-3'} touch-manipulation rounded-md border py-1.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan ${value === o.value ? 'border-neon-cyan bg-neon-cyan/15 text-neon-cyan' : 'border-board-700 text-slate-400 hover:border-slate-500'}`}>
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
  const [steerMode, setSteerMode] = useState('tilt');
  const [invertBrake, setInvertBrake] = useState(false);
  const [tiltSensitivity, setTiltSensitivity] = useState('normal');
  const [funMode, setFunMode] = useState(false); // true = no quiz gates / questions at all
  const { portrait, small, w } = useViewport();

  const mustRotate = touchControls && portrait; // phones/tablets play sideways only

  const start = async () => {
    if (mustRotate) return;
    let mode = steerMode;
    if (touchControls) {
      // Fullscreen + landscape lock where allowed (Android Chrome); iPhone Safari ignores both. Must start inside the tap.
      try {
        Promise.resolve(document.documentElement.requestFullscreen?.())
          .then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
      } catch { /* ignore */ }
      // iOS only grants motion access from a tap; if refused we use on-screen buttons.
      if (mode === 'tilt' && !(await TiltController.requestPermission())) mode = 'buttons';
    }
    onStart({ laps, difficulty, touchControls, autoGas, steerMode: mode, invertBrake, tiltSensitivity, funMode });
  };

  const wide = small && !portrait; // short landscape (phone on its side): two columns
  const tight = wide && w < 760;   // older/smaller phones: drop the help text so the settings get the room
  const controlsHelp = (
<dl className={`grid max-w-3xl grid-cols-1 gap-x-8 gap-y-1 text-sm text-slate-400 ${wide ? 'text-xs' : 'mb-6 sm:grid-cols-2'}`}>
        <div><dt className="inline font-semibold text-slate-200">Drive: </dt><dd className="inline">{touchControls ? `${steerMode === 'tilt' ? `tilt the phone left / right to steer, pull the top edge ${invertBrake ? 'away from' : 'toward'} you to brake` : '◀ ▶ to steer, BRAKE to slow'}${autoGas ? ' (the kart accelerates by itself)' : ', GAS to accelerate'}` : 'W A S D or arrow keys'}</dd></div>
        <div><dt className="inline font-semibold text-slate-200">Use item: </dt><dd className="inline">{touchControls ? 'tap the item button (bottom centre)' : 'Space or E'}</dd></div>
        <div><dt className="inline font-semibold text-slate-200">Quiz gates: </dt><dd className="inline">{funMode ? 'none in Just for fun mode, no questions at all' : `one per lap: the race freezes until you answer or the timer ends${touchControls ? '' : ' (keys 1 to 4)'}`}</dd></div>
        <div><dt className="inline font-semibold text-slate-200">Pause: </dt><dd className="inline">{touchControls ? 'the pause button (top right)' : 'Esc'}</dd></div>
      </dl>
  );

  const startBtn = (
    <button onClick={start} disabled={mustRotate}
          className="min-h-11 w-full disabled:cursor-not-allowed disabled:opacity-40 rounded-lg bg-neon-cyan py-3 font-display text-lg font-bold text-board-950 shadow-[0_0_24px_rgba(34,211,238,0.45)] transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
          {mustRotate ? 'Rotate to landscape to start' : 'Start race'}
        </button>
  );
  const learnBtn = (
    <button onClick={() => setLearn((v) => !v)} aria-expanded={learn}
          className="min-h-11 w-full touch-manipulation rounded-lg border border-board-700 py-2 font-semibold text-slate-300 hover:border-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan">
          {wide ? 'How it works' : `${learn ? 'Hide' : 'Show'} how the package works`}
        </button>
  );

  return (
    <main className={`circuit-bg flex h-full overflow-auto ${tight ? 'p-2' : 'p-4 sm:p-6'} ${wide ? 'flex-row justify-center gap-8' : 'flex-col items-center gap-6'}`}
      style={{ paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))' }}>
      <div className={`flex flex-col items-center gap-4 ${wide ? `my-auto shrink-0 ${tight ? 'w-[24%] max-w-[10rem]' : 'w-[32%] max-w-[17rem]'}` : ''}`}>
      <header className={`text-center ${wide ? '' : 'mt-6'}`}>
        <h1 className={`neon-title font-display font-black tracking-wide text-white ${tight ? 'text-3xl' : wide ? 'text-4xl' : 'text-5xl sm:text-7xl'}`}>HBM <span className="text-neon-cyan">CIRCUIT</span> RUSH</h1>
        {!tight && <p className={`text-slate-400 ${wide ? 'mt-2 text-sm' : 'mt-3'}`}>Race through a chip package. Learn why memory sits right next to the GPU.</p>}
      </header>
      <div className={`flex gap-2${tight ? ' hidden' : ''}`} aria-hidden="true">
        {KART_COLORS.map((c) => <span key={c.name} className="h-3 w-10 rounded-sm" style={{ background: cssColor(c.hex), boxShadow: `0 0 12px ${cssColor(c.hex)}` }} />)}
      </div>

      {wide && !tight && controlsHelp}
      </div>
      <div className={`flex w-full flex-col items-center gap-4 ${wide ? 'my-auto min-w-0 max-w-2xl flex-1' : ''}`}>
      <section className={`w-full rounded-xl border border-board-700 bg-board-900/80 backdrop-blur ${tight ? 'p-2' : wide ? 'p-3' : 'max-w-md space-y-4 p-6'}`}>
        <StackCtx.Provider value={tight ? 2 : wide ? 1 : 0}>
        <div className={wide ? 'grid grid-cols-2 gap-x-4 gap-y-1.5' : 'space-y-4'}>
        <Choice label="Laps" value={laps} onChange={setLaps} options={[{ value: 1, label: '1' }, { value: 3, label: '3' }, { value: 5, label: '5' }]} />
        <Choice label="Bot difficulty" value={difficulty} onChange={setDifficulty} options={[{ value: 'easy', label: 'Easy' }, { value: 'normal', label: 'Normal' }, { value: 'hard', label: 'Hard' }]} />
        <Choice label="Mode" value={funMode} onChange={setFunMode} options={[{ value: false, label: 'Quiz race' }, { value: true, label: 'Just for fun' }]} />
        <Choice label="On-screen controls" value={touchControls} onChange={setTouchControls} options={[{ value: true, label: 'On' }, { value: false, label: 'Off' }]} />
        {touchControls && <Choice label="Auto-accelerate" value={autoGas} onChange={setAutoGas} options={[{ value: true, label: 'On' }, { value: false, label: 'Off' }]} />}
        {touchControls && <Choice label="Steering" value={steerMode} onChange={setSteerMode} options={[{ value: 'tilt', label: 'Tilt' }, { value: 'buttons', label: 'Buttons' }]} />}
        {touchControls && steerMode === 'tilt' && <Choice label="Tilt sensitivity" value={tiltSensitivity} onChange={setTiltSensitivity} options={[{ value: 'low', label: 'Low' }, { value: 'normal', label: 'Normal' }, { value: 'high', label: 'High' }]} />}
        {touchControls && steerMode === 'tilt' && <Choice label="Brake by" value={invertBrake} onChange={setInvertBrake} options={[{ value: false, label: 'Pull toward me' }, { value: true, label: 'Push away' }]} />}
                {mustRotate && <p className="col-span-2 text-sm font-semibold text-neon-yellow">Rotate your device to landscape to play.</p>}
        </div>
        </StackCtx.Provider>
        {wide ? <div className="mt-2 flex gap-2"><div className="flex-[2]">{startBtn}</div><div className="flex-1">{learnBtn}</div></div> : <>{startBtn}{learnBtn}</>}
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
