import { cssColor, formatTime } from '../utils/format.js';
import StackDiagram from './StackDiagram.jsx';

const btn = 'min-h-11 touch-manipulation rounded-lg px-4 py-2.5 font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan';
const ghost = `${btn} border border-board-700 text-slate-200 hover:border-slate-500`;

function Panel({ title, children, wide }) {
  // m-auto centres the card when it fits and lets it scroll from the top when it doesn't (small phones).
  return (
    <div className="absolute inset-0 flex overflow-auto bg-board-950/85 p-3 backdrop-blur-sm sm:p-4" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))', paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      <div className={`m-auto w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} rounded-xl border border-board-700 bg-board-900 p-4 shadow-2xl sm:p-6`}>
        <h2 className="mb-3 font-display text-2xl font-bold text-white sm:mb-4 sm:text-3xl">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function EduPopup({ popup, onClose, compact }) {
  return (
    <Panel title={popup.title} wide>
      <div className="space-y-3 text-sm leading-relaxed text-slate-200">{popup.body.map((b, i) => <p key={i}>{b}</p>)}</div>
      {/* On phones the button comes first so it is never below the fold; desktop keeps text, diagram, button. */}
      <div className={compact ? 'flex flex-col' : ''}>
        <div className={`my-4 ${compact ? 'order-2' : ''}`}><StackDiagram /></div>
        <button className={`${btn} w-full bg-neon-cyan text-board-950 ${compact ? 'order-1 mt-4' : ''}`} onClick={onClose}>Continue racing</button>
      </div>
    </Panel>
  );
}

export function PauseMenu({ onResume, onRestart, onExit, touch, autoGas, onToggleAutoGas, steerMode, onToggleSteer, invertBrake, onToggleInvert, tiltSensitivity, onCycleSensitivity }) {
  return (
    <Panel title="Paused">
      <div className="flex flex-col gap-2">
        <button className={`${btn} bg-neon-cyan text-board-950`} onClick={onResume}>Resume</button>
        {touch && <button className={ghost} onClick={onToggleSteer}>Steering: <b className="text-neon-cyan">{steerMode === 'tilt' ? 'Tilt' : 'Buttons'}</b></button>}
        {touch && steerMode === 'tilt' && <button className={ghost} onClick={onCycleSensitivity}>Tilt sensitivity: <b className="text-neon-cyan">{{ low: 'Low', normal: 'Normal', high: 'High' }[tiltSensitivity]}</b></button>}
        {touch && steerMode === 'tilt' && <button className={ghost} onClick={onToggleInvert}>Brake: <b className="text-neon-cyan">{invertBrake ? 'push top edge away' : 'pull top edge toward you'}</b></button>}
        {touch && <button className={ghost} onClick={onToggleAutoGas} aria-pressed={autoGas}>Auto-accelerate: <b className={autoGas ? 'text-neon-cyan' : 'text-slate-400'}>{autoGas ? 'On' : 'Off'}</b></button>}
        <button className={ghost} onClick={onRestart}>Restart race</button>
        <button className={ghost} onClick={onExit}>Main menu</button>
      </div>
    </Panel>
  );
}

export function ResultsScreen({ results, onRestart, onExit }) {
  const p = results.player;
  const stat = (label, value) => <div className="rounded-lg bg-board-800 p-3"><div className="text-xs text-slate-400">{label}</div><div className="font-display text-lg font-bold text-white">{value}</div></div>;
  return (
    <Panel title="Final results" wide>
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-neon-yellow/60 bg-yellow-950/30 p-3"><div className="text-xs text-yellow-200">Grand Prix Champion</div><div className="font-display text-xl font-bold text-white">🏆 {results.grandPrix}</div></div>
        <div className="rounded-lg border border-neon-purple/60 bg-purple-950/30 p-3"><div className="text-xs text-purple-200">Semiconductor Engineer Champion</div><div className="font-display text-xl font-bold text-white">🎓 {results.engineer}</div></div>
      </div>
      <div className="mb-4 overflow-x-auto"><table className="w-full min-w-[30rem] text-left text-sm">
        <thead className="text-xs text-slate-400"><tr><th className="py-1">Pos</th><th>Kart</th><th>Time</th><th className="text-right">Place</th>{!results.funMode && <th className="text-right">Quiz</th>}<th className="text-right">HBM</th><th className="text-right">Jam</th><th className="text-right">Total</th></tr></thead>
        <tbody>
          {results.rows.map((r) => (
            <tr key={r.id} className={`border-t border-board-700 ${r.isPlayer ? 'bg-neon-cyan/10' : ''}`}>
              <td className="py-1.5 font-display">{r.rank}</td>
              <td><span className="mr-2 inline-block h-3 w-3 rounded-sm align-middle" style={{ background: cssColor(r.color) }} />{r.name}</td>
              <td className="font-display text-xs">{r.finished ? formatTime(r.finishTime) : 'DNF'}</td>
              <td className="text-right">{r.points.place}</td>{!results.funMode && <td className="text-right">{r.points.quiz}</td>}<td className="text-right">{r.points.hbm}</td><td className="text-right">{r.points.congestion}</td>
              <td className="text-right font-display font-bold">{r.total}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {results.funMode ? stat('Your position', `${p.rank} / ${results.rows.length}`) : stat('Your quiz accuracy', p.accuracy == null ? 'n/a' : `${p.accuracy}% (${p.quizCorrect}/${p.quizTotal})`)}
        {stat('Your time', p.finishTime ? formatTime(p.finishTime) : 'DNF')}
        {stat('Items collected', p.items)}
        {stat('HBM components', p.hbm)}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button className={`${btn} flex-1 bg-neon-cyan text-board-950`} onClick={onRestart}>Race again</button>
        <button className={`${ghost} flex-1`} onClick={onExit}>Main menu</button>
      </div>
    </Panel>
  );
}
