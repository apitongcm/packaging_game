import { useCallback, useEffect, useRef, useState } from 'react';
import { RaceEngine } from '../engine/RaceEngine.js';
import { eventBus } from '../engine/emitter.js';
import { useViewport } from '../hooks/useViewport.js';
import { Hud, Countdown } from './Hud.jsx';
import Toasts from './Toasts.jsx';
import QuizPanel from './QuizPanel.jsx';
import TouchControls from './TouchControls.jsx';
import RotatePrompt from './RotatePrompt.jsx';
import { PauseMenu, ResultsScreen, EduPopup } from './Overlays.jsx';

export default function RaceScreen({ settings, onExit }) {
  const mount = useRef(null), engine = useRef(null), seq = useRef(0);
  const vp = useViewport();
  const [runKey, setRunKey] = useState(0);
  const [paused, setPaused] = useState(false);
  const [race, setRace] = useState(null);
  const [count, setCount] = useState(null);
  const [results, setResults] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [quizResult, setQuizResult] = useState(null);
  const [popup, setPopup] = useState(null);
  const [autoGas, setAutoGas] = useState(settings.autoGas);
  const [steerMode, setSteerMode] = useState(settings.steerMode || 'tilt');
  const [invertBrake, setInvertBrake] = useState(!!settings.invertBrake);
  const [tiltSensitivity, setTiltSensitivity] = useState(settings.tiltSensitivity || 'normal');

  const touch = settings.touchControls;
  const compact = touch || vp.small; // phone-sized or finger-driven: compact HUD, nothing in the thumb zones
  const blocked = touch && vp.portrait; // phones/tablets must be held sideways: no playing in portrait

  useEffect(() => {
    const e = new RaceEngine(mount.current, { ...settings, autoGas, steerMode, invertBrake, tiltSensitivity }, eventBus);
    engine.current = e;
    return () => { e.dispose(); engine.current = null; };
  }, [runKey]);

  useEffect(() => { engine.current?.setAutoGas(autoGas); }, [autoGas, runKey]);
  useEffect(() => { engine.current?.setSteerMode(steerMode); }, [steerMode, runKey]);
  useEffect(() => { engine.current?.setInvertBrake(invertBrake); }, [invertBrake, runKey]);
  useEffect(() => { engine.current?.setTiltSensitivity(tiltSensitivity); }, [tiltSensitivity, runKey]);

  useEffect(() => {
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    const h = {
      'race:state': setRace,
      'race:countdown': ({ value }) => { setCount(value); if (value === 0) later(() => setCount(null), 900); },
      'race:finished': setResults,
      toast: (t) => { const id = ++seq.current; setToasts((l) => [...l.slice(-3), { ...t, id }]); later(() => setToasts((l) => l.filter((x) => x.id !== id)), t.hold ? 7000 : 4500); },
      'quiz:open': (q) => { setQuizResult(null); setQuiz(q); },
      'quiz:result': (r) => { setQuiz((q) => { r.correctText = q?.options[r.correctIndex]; return null; }); setQuizResult(r); later(() => setQuizResult(null), 6000); },
      popup: setPopup,
      'tilt:unavailable': () => { setSteerMode('buttons'); const id = ++seq.current; setToasts((l) => [...l.slice(-3), { id, icon: '📱', title: 'Tilt not available', text: 'No motion sensor data (it needs HTTPS and permission), so on-screen buttons are used instead.', tone: 'bad' }]); later(() => setToasts((l) => l.filter((x) => x.id !== id)), 6000); },
    };
    Object.entries(h).forEach(([k, f]) => eventBus.on(k, f));
    return () => { Object.entries(h).forEach(([k, f]) => eventBus.off(k, f)); timers.forEach(clearTimeout); };
  }, []);

  // One place decides whether the game clock runs: menu pause, an info popup, or a phone held upright all stop it
  // (which also stops an open quiz question's countdown).
  const halted = paused || !!popup || blocked;
  useEffect(() => { if (halted) engine.current?.pause(); else engine.current?.resume(); }, [halted, runKey]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !results && !popup) setPaused((p) => !p); };
    // Phone locked, app switched or tab hidden: pause so the race (and any open question) waits for you.
    const onHide = () => { if (document.hidden && !results) setPaused(true); };
    window.addEventListener('keydown', onKey); document.addEventListener('visibilitychange', onHide);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onHide); };
  }, [results, popup]);

  const restart = useCallback(() => {
    setResults(null); setPaused(false); setCount(null); setRace(null); setToasts([]); setQuiz(null); setQuizResult(null); setPopup(null);
    setRunKey((k) => k + 1);
  }, []);
  const closePopup = () => setPopup(null);

  return (
    <div className="game-root relative h-full w-full overflow-hidden">
      <div ref={mount} key={runKey} className="game-canvas absolute inset-0" />
      <Hud race={race} compact={compact} portrait={vp.portrait} showItem={!touch} onPause={() => setPaused(true)} />
      {touch && race && !results && <TouchControls engine={engine} player={race.player} autoGas={autoGas} steerMode={steerMode} frozen={!!quiz} />}
      <Toasts toasts={toasts} compact={compact} portrait={vp.portrait} />
      <QuizPanel quiz={quiz} left={race?.quiz?.left} result={quizResult} touch={touch} compact={compact} portrait={vp.portrait} onAnswer={(i) => engine.current?.answerQuiz(i)} />
      <Countdown value={count} />
      {popup && <EduPopup popup={popup} onClose={closePopup} compact={compact} />}
      {paused && !results && !popup && (
        <PauseMenu onResume={() => setPaused(false)} onRestart={restart} onExit={onExit}
          touch={touch} autoGas={autoGas} onToggleAutoGas={() => setAutoGas((v) => !v)}
          steerMode={steerMode} onToggleSteer={() => setSteerMode((m) => (m === 'tilt' ? 'buttons' : 'tilt'))}
          invertBrake={invertBrake} onToggleInvert={() => setInvertBrake((v) => !v)}
          tiltSensitivity={tiltSensitivity} onCycleSensitivity={() => setTiltSensitivity((s) => ({ low: 'normal', normal: 'high', high: 'low' }[s]))} />
      )}
      {results && <ResultsScreen results={results} onRestart={restart} onExit={onExit} />}
      {blocked && !results && <RotatePrompt />}
    </div>
  );
}
