export const cssColor = (n) => '#' + n.toString(16).padStart(6, '0');
export function formatTime(sec) {
  if (sec == null) return '--:--.---';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`;
}
