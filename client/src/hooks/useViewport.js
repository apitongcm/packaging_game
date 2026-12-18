import { useEffect, useState } from 'react';

/** True when the primary input is a finger (phones, tablets). Used for sensible defaults only. */
export const detectTouch = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

/** Live window size + orientation. `small` = phone-sized in either orientation. */
export function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [v, setV] = useState(read);
  useEffect(() => {
    const on = () => setV(read());
    window.addEventListener('resize', on); window.addEventListener('orientationchange', on);
    return () => { window.removeEventListener('resize', on); window.removeEventListener('orientationchange', on); };
  }, []);
  return { w: v.w, h: v.h, portrait: v.h > v.w, small: v.h < 520 || v.w < 640 };
}
