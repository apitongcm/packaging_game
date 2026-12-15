export default function Toasts({ toasts, compact, portrait }) {
  // Compact (phone / touch): keep clear of the HUD cards at the top and the thumb buttons at the bottom.
  const pos = !compact ? 'left-4 top-28 w-80'
    : portrait ? 'left-2 right-2 bottom-52' : 'left-2 top-28 w-[min(17rem,38vw)]';
  const list = compact ? toasts.slice(-2) : toasts;
  return (
    <div className={`pointer-events-none absolute space-y-2 ${pos}`} style={compact ? { marginBottom: 'env(safe-area-inset-bottom)', marginLeft: 'env(safe-area-inset-left)' } : undefined} aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={`toast-in rounded-lg border-l-4 bg-board-950/90 backdrop-blur ${compact ? 'p-2' : 'p-3'} ${t.tone === 'bad' ? 'border-neon-red' : 'border-neon-green'}`}>
          <div className={`flex items-center gap-2 font-display font-bold text-white ${compact ? 'text-xs' : 'text-sm'}`}><span className={compact ? 'text-base' : 'text-xl'} aria-hidden="true">{t.icon}</span>{t.title}</div>
          <p className={`mt-1 leading-relaxed text-slate-300 ${compact ? 'text-[11px]' : 'text-xs'}`}>{t.text}</p>
        </div>
      ))}
    </div>
  );
}
