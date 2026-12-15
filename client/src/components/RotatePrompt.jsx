/** Full-screen block shown on phones/tablets held upright. The race is paused underneath until the device is turned sideways. */
export default function RotatePrompt() {
  return (
    <div role="alertdialog" aria-live="assertive" aria-label="Rotate your device to landscape to play"
      className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-board-950 p-8 text-center">
      <svg viewBox="0 0 64 64" className="rotate-hint h-24 w-24 text-neon-cyan" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="21" y="8" width="22" height="40" rx="4" /><line x1="29" y1="43" x2="35" y2="43" />
        <path d="M12 56c10 6 30 6 40 0" /><path d="M50 50l3 6-7 1" />
      </svg>
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Rotate your phone</h2>
        <p className="mt-2 text-slate-400">HBM Circuit Rush is played sideways. Turn your device to landscape and the race will continue.</p>
      </div>
    </div>
  );
}
