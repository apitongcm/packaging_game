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

/** `frozen` = a quiz question is open: the world is stopped, so the controls fade out and ignore touches. */
export default function TouchControls({ engine, player, autoGas, frozen }) {
  const key = (name) => (down) => engine.current?.setKey(name, down);
  const item = <ItemButton player={player} onUse={() => engine.current?.useItemNow()} big={autoGas} disabled={frozen} />;
  return (
    <div aria-hidden={frozen} className={`pointer-events-none absolute transition-opacity ${frozen ? 'opacity-0' : 'opacity-100'}`}
      style={{ inset: 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' }}>
      <div className="absolute bottom-3 left-3 flex gap-3">
        <HoldButton label="Steer left" onHold={key('left')} scale={1.1} disabled={frozen} className="text-3xl">◀</HoldButton>
        <HoldButton label="Steer right" onHold={key('right')} scale={1.1} disabled={frozen} className="text-3xl">▶</HoldButton>
      </div>
      <div className="absolute bottom-3 right-3 flex flex-col items-end gap-3">
        {!autoGas && item}
        <div className="flex items-end gap-3">
          <HoldButton label="Brake or reverse" onHold={key('down')} tint="red" scale={0.8} disabled={frozen} className="text-xs">BRAKE</HoldButton>
          {autoGas ? item : <HoldButton label="Accelerate" onHold={key('up')} tint="green" scale={1.1} disabled={frozen} className="text-sm">GAS</HoldButton>}
        </div>
      </div>
    </div>
  );
}
