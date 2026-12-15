import { useEffect, useRef, useState } from 'react';

// Button size follows the screen's short side so it suits both phones and tablets, in either orientation.
const SIZE = 'clamp(56px, 17vmin, 88px)';
const base = 'pointer-events-auto touch-none select-none flex items-center justify-center rounded-full border-2 font-display font-bold text-white backdrop-blur-sm transition-transform';

// Full class names (Tailwind can only generate classes it can see written out).
const TINTS = {
  cyan: { idle: 'border-neon-cyan/70 bg-board-950/55', held: 'border-neon-cyan/70 bg-neon-cyan/45 scale-95' },
  red: { idle: 'border-neon-red/70 bg-board-950/55', held: 'border-neon-red/70 bg-neon-red/45 scale-95' },
  green: { idle: 'border-neon-green/70 bg-board-950/55', held: 'border-neon-green/70 bg-neon-green/45 scale-95' },
};

/** A button that reports held / released. Pointer capture keeps it pressed even if the finger slides off. */
function HoldButton({ onHold, label, children, tint = 'cyan', scale = 1, disabled, className = '' }) {
  const [down, setDown] = useState(false);
  const pid = useRef(null);
  const cb = useRef(onHold); cb.current = onHold;

  const start = (e) => {
    if (disabled || pid.current !== null) return;
    e.preventDefault(); pid.current = e.pointerId;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* unsupported: still works while the finger stays on it */ }
    setDown(true); cb.current(true);
  };
  const end = (e) => {
    if (e.pointerId !== pid.current) return;
    pid.current = null; setDown(false); cb.current(false);
  };
  useEffect(() => () => cb.current(false), []); // never leave a key stuck if the button unmounts

  return (
    <button type="button" aria-label={label} aria-pressed={down} tabIndex={-1}
      onPointerDown={start} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onContextMenu={(e) => e.preventDefault()}
      className={`${base} ${down ? TINTS[tint].held : TINTS[tint].idle} ${className}`}
      style={{ width: `calc(${SIZE} * ${scale})`, height: `calc(${SIZE} * ${scale})` }}>
      {children}
    </button>
  );
}

function ItemButton({ player, onUse, big, disabled }) {
  const it = player.item, cd = player.cooldown, ready = !!it && cd <= 0 && !disabled;
  const size = `calc(${SIZE} * ${big ? 1.15 : 1})`;
  return (
    <button type="button" aria-label={it ? `Use item: ${it.name}` : 'No item'} tabIndex={-1}
      onPointerDown={(e) => { e.preventDefault(); if (ready) onUse(); }} onContextMenu={(e) => e.preventDefault()}
      className={`${base} flex-col ${ready ? 'animate-pulse' : ''}`}
      style={{ width: size, height: size, borderColor: it ? it.color : '#334155', background: ready ? 'rgba(250,204,21,0.2)' : 'rgba(3,7,18,0.55)' }}>
      <span className="text-3xl leading-none" aria-hidden="true">{it ? it.icon : '·'}</span>
      <span className="mt-0.5 text-[10px] leading-none text-slate-300">{!it ? 'ITEM' : cd > 0 ? `${cd.toFixed(1)}s` : 'USE'}</span>
    </button>
  );
}

/** Small live gauge of the phone's tilt: the dot slides with steering, and BRAKE lights up when you tilt to brake. */
function TiltMeter({ engine }) {
  const dot = useRef(null), brake = useRef(null);
  useEffect(() => {
    let raf;
    const loop = () => {
      const t = engine.current?.tilt?.read();
      if (t && dot.current) {
        dot.current.style.transform = `translateX(${(t.steer * 62).toFixed(1)}px)`;
        dot.current.style.background = Math.abs(t.steer) > 0.02 ? '#22d3ee' : '#64748b';
        brake.current.style.opacity = t.brake ? '1' : '0.25';
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="flex flex-col items-center gap-1" aria-hidden="true">
      <span ref={brake} className="rounded bg-red-950/80 px-2 py-0.5 font-display text-[10px] font-bold text-neon-red" style={{ opacity: 0.25 }}>BRAKE</span>
      <div className="relative h-3 w-40 rounded-full border border-board-700 bg-board-950/70 backdrop-blur-sm">
        <span className="absolute left-1/2 top-0 h-full w-px bg-slate-600" />
        <span ref={dot} className="absolute left-1/2 top-1/2 -ml-2 -mt-2 h-4 w-4 rounded-full bg-slate-500 transition-colors" />
      </div>
    </div>
  );
}

/**
 * Touch layout. The item button is bottom-centre (the view is shifted up so it never covers your kart).
 *   steerMode 'tilt'    : steer by tilting the phone; brake by pulling the top edge toward you. No steering buttons.
 *   steerMode 'buttons' : fallback when the sensor is unavailable (or chosen): ◀ ▶ on the left, BRAKE on the right.
 * `frozen` = a quiz question is open: the world is stopped, so the controls fade out and ignore touches.
 */
export default function TouchControls({ engine, player, autoGas, steerMode, frozen }) {
  const key = (name) => (down) => engine.current?.setKey(name, down);
  const tilt = steerMode === 'tilt';
  return (
    <div aria-hidden={frozen} className={`pointer-events-none absolute transition-opacity ${frozen ? 'opacity-0' : 'opacity-100'}`}
      style={{ inset: 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' }}>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
        {tilt && <TiltMeter engine={engine} />}
        <ItemButton player={player} onUse={() => engine.current?.useItemNow()} big disabled={frozen} />
      </div>

      {!tilt && (
        <>
          {/* Buttons mode: one button on each side edge, halfway up the screen (easy to reach with either thumb) */}
          <div className="absolute left-3 top-1/2 -translate-y-1/2">
            <HoldButton label="Steer left" onHold={key('left')} scale={1.1} disabled={frozen} className="text-3xl">◀</HoldButton>
          </div>
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <HoldButton label="Steer right" onHold={key('right')} scale={1.1} disabled={frozen} className="text-3xl">▶</HoldButton>
          </div>
        </>
      )}
      {(!tilt || !autoGas) && (
        <div className="absolute bottom-3 right-3 flex items-end gap-3">
          {!tilt && <HoldButton label="Brake or reverse" onHold={key('down')} tint="red" scale={0.8} disabled={frozen} className="text-xs">BRAKE</HoldButton>}
          {!autoGas && <HoldButton label="Accelerate" onHold={key('up')} tint="green" scale={1.1} disabled={frozen} className="text-sm">GAS</HoldButton>}
        </div>
      )}
    </div>
  );
}
