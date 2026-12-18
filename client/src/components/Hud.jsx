import { cssColor, formatTime } from '../utils/format.js';

export function PauseIcon({ className = 'h-4 w-4' }) {
  return <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1" /><rect x="9.5" y="2" width="3.5" height="12" rx="1" /></svg>;
}

export function Countdown({ value }) {
  if (value == null) return null;
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <span key={value} className="count-pop font-display text-7xl font-black text-white sm:text-9xl" style={{ textShadow: '0 0 40px #22d3ee' }}>{value === 0 ? 'GO!' : value}</span>
    </div>
  );
}

function CongestionBanner({ c, compact, portrait }) {
  if (!c) return null;
  const warn = c.phase === 'warning';
  const color = warn ? 'warn-blink border-neon-yellow bg-yellow-950/70' : 'border-neon-red bg-red-950/70';
  if (compact) {
    return (
      <div className={`rounded-lg border-2 px-3 py-1 text-center backdrop-blur ${color} ${portrait ? 'w-[min(22rem,94vw)]' : 'w-[min(22rem,46vw)]'}`}>
        <div className="font-display text-xs font-bold text-white">{warn ? 'CONGESTION AHEAD' : 'INTERPOSER CONGESTION'} · {Math.ceil(c.remaining)}s</div>
        <div className="text-[11px] text-slate-200">Free lane: <b className="text-neon-cyan">{c.free}</b> (silicon bridge bypass)</div>
      </div>
    );
  }
  return (
    <div className={`w-[min(30rem,90vw)] rounded-lg border-2 px-4 py-2 text-center backdrop-blur ${color}`}>
      <div className="font-display text-lg font-bold text-white">{warn ? 'INTERPOSER CONGESTION AHEAD' : 'INTERPOSER CONGESTION'}</div>
      <div className="text-sm text-slate-200">{warn ? 'Starts in' : 'Ends in'} <b>{Math.ceil(c.remaining)}s</b> · Free lane: <b className="text-neon-cyan">{c.free}</b> (silicon bridge bypass)</div>
      <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-300">
        Traffic density
        <div className="h-2 flex-1 overflow-hidden rounded bg-board-800"><div className="h-full bg-neon-red transition-all" style={{ width: `${Math.round(c.density * 100)}%` }} /></div>
        {Math.round(c.density * 100)}%
      </div>
    </div>
  );
}

function ItemSlot({ p }) {
  const it = p.item, cd = p.cooldown;
  return (
    <div className="flex items-center gap-3 rounded-xl border-2 bg-board-950/85 px-4 py-2 backdrop-blur" style={{ borderColor: it ? it.color : '#1e293b' }}>
      <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-board-800 text-4xl" aria-hidden="true">{it ? it.icon : ''}</div>
      <div className="min-w-40">
        <div className="font-display text-sm font-bold text-white">{it ? it.name : 'No item'}</div>
        <div className="text-xs text-slate-400">{it ? (cd > 0 ? `Ready in ${cd.toFixed(1)}s` : 'Press Space to use') : 'Drive through a yellow block'}</div>
        {cd > 0 && <div className="mt-1 h-1 overflow-hidden rounded bg-board-800"><div className="h-full bg-neon-cyan" style={{ width: `${(1 - cd / p.cooldownTotal) * 100}%` }} /></div>}
      </div>
    </div>
  );
}

function Chips({ p }) {
  return (
    <>
      {p.shield && <span className="rounded-full border border-neon-green bg-green-950/80 px-2.5 py-1 text-xs text-green-200">🛡️ Shield</span>}
      {p.effects.map((e) => (
        <span key={e.id} className={`rounded-full border px-2.5 py-1 text-xs ${e.kind === 'buff' ? 'border-neon-cyan bg-cyan-950/80 text-cyan-100' : 'border-neon-red bg-red-950/80 text-red-100'}`}>
          {e.icon} {e.name} {e.remaining.toFixed(1)}s
        </span>
      ))}
    </>
  );
}

const SAFE = { inset: 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' };

/**
 * compact  = phone-sized screen or on-screen controls: smaller cards, nothing in the bottom corners (thumb zones).
 * showItem = draw the item slot (hidden when the touch item button already shows it).
 */
export function Hud({ race, compact, portrait, showItem, onPause }) {
  if (!race) return null;
  const p = race.player;

  if (compact) {
    return (
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute" style={SAFE}>
          <div className="absolute left-2 top-2 rounded-lg border border-board-700 bg-board-950/80 px-2.5 py-1.5 backdrop-blur">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-[10px] text-slate-400">LAP {p.lap}/{race.laps}</span>
              <span className={`font-display text-sm font-bold ${race.frozen ? 'text-neon-cyan' : 'text-white'}`}>{race.frozen && <PauseIcon className="mr-1 inline h-3 w-3" />}{formatTime(race.elapsed)}</span>
            </div>
            <div className="flex items-baseline gap-3">
              <span className="font-display text-lg font-bold leading-tight text-white">P{p.position}<span className="text-[10px] font-medium text-slate-400">/6</span></span>
              <span className="font-display text-sm text-white">{p.speed}<span className="text-[10px] text-slate-400"> km/h</span></span>
            </div>
            <div className="text-[10px] text-slate-300">{!race.fun && <>Quiz <b className="text-white">{p.score.quiz}</b> · </>}HBM <b className="text-white">{p.score.hbm}</b> · Jam <b className="text-white">{p.score.congestion}</b></div>
            {p.congested && <div className="text-[10px] font-semibold text-neon-red">Congested lane (-55%)</div>}
          </div>

          <div className={`absolute right-2 top-2 flex flex-col items-end gap-1 ${portrait ? 'w-28' : 'w-36'}`}>
            <button type="button" aria-label="Pause" onClick={onPause} className="pointer-events-auto flex h-10 w-10 touch-manipulation items-center justify-center rounded-lg border border-board-700 bg-board-950/80 text-white backdrop-blur"><PauseIcon className="h-5 w-5" /></button>
            <div className="w-full space-y-px rounded-lg border border-board-700 bg-board-950/80 p-1 backdrop-blur">
              {race.standings.map((r) => (
                <div key={r.id} className="flex items-center gap-1.5 rounded px-1 text-[11px] leading-[15px]" style={{ background: r.isPlayer ? 'rgba(34,211,238,0.14)' : 'transparent' }}>
                  <span className="w-2 text-right font-display text-[9px] text-slate-400">{r.position}</span>
                  <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: cssColor(r.color) }} />
                  <span className="flex-1 truncate">{r.name}</span>
                  <span className="font-display text-[9px] text-slate-400">{r.finished ? 'FIN' : `L${r.lap}`}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Alerts + active effects sit top-centre (beside the cards in landscape, under them in portrait) */}
          <div className={`absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 ${portrait ? 'top-44' : 'top-2'}`}>
            <CongestionBanner c={race.congestion} compact portrait={portrait} />
            <div className="flex max-w-[min(22rem,94vw)] flex-wrap justify-center gap-1"><Chips p={p} /></div>
          </div>

          {showItem && <div className="absolute bottom-3 left-1/2 -translate-x-1/2 scale-90"><ItemSlot p={p} /></div>}
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute left-4 top-4 rounded-lg border border-board-700 bg-board-950/80 px-4 py-2 backdrop-blur">
        <div className="font-display text-xs text-slate-400">Lap {p.lap}/{race.laps}</div>
        <div className={`font-display text-2xl font-bold ${race.frozen ? 'text-neon-cyan' : 'text-white'}`}>{race.frozen && <PauseIcon className="mr-2 inline h-5 w-5" />}{formatTime(race.elapsed)}</div>
      </div>

      <div className="absolute right-4 top-4 w-56 space-y-1 rounded-lg border border-board-700 bg-board-950/80 p-2 backdrop-blur">
        {race.standings.map((r) => (
          <div key={r.id} className="flex items-center gap-2 rounded px-2 py-0.5 text-sm" style={{ background: r.isPlayer ? 'rgba(34,211,238,0.12)' : 'transparent' }}>
            <span className="w-3 text-right font-display text-xs text-slate-400">{r.position}</span>
            <span className="h-3 w-3 rounded-sm" style={{ background: cssColor(r.color) }} />
            <span className="flex-1 truncate">{r.name}</span>
            <span className="font-display text-[10px] text-slate-400">{r.finished ? 'FIN' : `L${r.lap}`}</span>
          </div>
        ))}
      </div>

      <div className="absolute left-1/2 top-4 -translate-x-1/2"><CongestionBanner c={race.congestion} /></div>

      <div className="absolute bottom-4 left-4 space-y-2">
        <div className="rounded-lg border border-board-700 bg-board-950/80 px-4 py-2 backdrop-blur">
          <div className="font-display text-xs text-slate-400">Position {p.position}/6</div>
          <div className="font-display text-3xl font-bold text-white">{p.speed} <span className="text-sm font-medium text-slate-400">km/h</span></div>
          {p.congested && <div className="text-xs font-semibold text-neon-red">In congested lane (-55%)</div>}
        </div>
        <div className="rounded-lg border border-board-700 bg-board-950/80 px-3 py-1.5 text-xs text-slate-300 backdrop-blur">
          {!race.fun && <>Quiz <b className="text-white">{p.score.quiz}</b> · </>}HBM <b className="text-white">{p.score.hbm}</b> · Congestion <b className="text-white">{p.score.congestion}</b>
        </div>
      </div>

      {showItem && <div className="absolute bottom-4 left-1/2 -translate-x-1/2"><ItemSlot p={p} /></div>}

      <div className="absolute bottom-4 right-4 flex max-w-xs flex-wrap justify-end gap-1.5"><Chips p={p} /></div>
    </div>
  );
}
